import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { ReportesRepository } from "../../src/infrastructure/repositories/reportes.repository";

describe("Integración: ReportesRepository con PostgreSQL Docker", () => {
  let pool: Pool;
  let repo: ReportesRepository;
  let clienteId: number;
  let tecnicoId: number;
  let vendedorId: number;

  beforeAll(() => {
    pool = new Pool({
      host: process.env.PGHOST ?? "localhost",
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "nova_computacion",
      user: process.env.PGUSER ?? "nova_admin",
      password: process.env.PGPASSWORD ?? "nova_password",
    });
    repo = new ReportesRepository(pool);
  });

  beforeEach(async () => {
    const dni = `RP${randomUUID().replaceAll("-", "").slice(0, 18)}`;
    const cliente = await pool.query<{ id_cliente: number }>(
      `INSERT INTO cliente (dni, nombre, apellido, direccion, telefono, codigo_postal)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id_cliente`,
      [dni, "Cliente", "Reportes", "Calle Reportes 1", "3515550000", "5000"],
    );
    const tecnico = await pool.query<{ id_empleado: number }>(
      `INSERT INTO empleado (nombre, apellido, rol)
       VALUES ($1, $2, $3)
       RETURNING id_empleado`,
      ["Técnico", "Reportes", "TECNICO"],
    );
    const vendedor = await pool.query<{ id_empleado: number }>(
      `INSERT INTO empleado (nombre, apellido, rol)
       VALUES ($1, $2, $3)
       RETURNING id_empleado`,
      ["Vendedor", "Reportes", "VENDEDOR"],
    );

    clienteId = cliente.rows[0]!.id_cliente;
    tecnicoId = tecnico.rows[0]!.id_empleado;
    vendedorId = vendedor.rows[0]!.id_empleado;
  });

  afterEach(async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `DELETE FROM cobro_orden
         WHERE nro_orden IN (SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1)`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM historial_estados_orden
         WHERE id_orden IN (SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1)`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM historial_estado
         WHERE nro_orden IN (SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1)`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM repuesto_utilizado
         WHERE nro_orden IN (SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1)`,
        [clienteId],
      );
      await client.query("DELETE FROM orden_trabajo WHERE id_cliente = $1", [clienteId]);
      await client.query(
        `DELETE FROM detalle_venta
         WHERE nro_ticket IN (SELECT nro_ticket FROM venta WHERE id_cliente = $1)`,
        [clienteId],
      );
      await client.query("DELETE FROM venta WHERE id_cliente = $1", [clienteId]);
      await client.query("DELETE FROM cliente WHERE id_cliente = $1", [clienteId]);
      await client.query("DELETE FROM empleado WHERE id_empleado IN ($1, $2)", [
        tecnicoId,
        vendedorId,
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  });

  afterAll(async () => {
    await pool.end();
  });

  async function insertarVenta(total: number, metodoPago: string, fecha: Date): Promise<void> {
    await pool.query(
      `INSERT INTO venta (fecha_hora, total, metodo_pago, id_empleado, id_cliente)
       VALUES ($1, $2, $3, $4, $5)`,
      [fecha, total, metodoPago, vendedorId, clienteId],
    );
  }

  async function insertarCobroTecnico(
    importe: number,
    metodoPago: string,
    fechaEntrega: Date,
    estado: string,
  ): Promise<void> {
    const orden = await pool.query<{ nro_orden: number }>(
      `INSERT INTO orden_trabajo (
         equipo, modelo, falla_reportada, importe_total, estado_actual,
         id_cliente, id_tecnico, id_vendedor_entrega, fecha_entrega
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING nro_orden`,
      [
        "Notebook",
        "Modelo Reportes",
        "Falla de prueba",
        importe,
        estado,
        clienteId,
        tecnicoId,
        vendedorId,
        estado === "ENTREGADO" ? fechaEntrega : null,
      ],
    );
    const nroOrden = orden.rows[0]!.nro_orden;

    if (estado === "ENTREGADO") {
      await pool.query(
        `INSERT INTO cobro_orden (nro_orden, id_vendedor, monto, metodo_pago, fecha)
         VALUES ($1, $2, $3, $4, $5)`,
        [nroOrden, vendedorId, importe, metodoPago, fechaEntrega],
      );
    }
  }

  test("consolida ventas y cobros técnicos entregados del día por método de pago", async () => {
    const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const antes = await repo.ventasDelDia();

    await insertarVenta(1_000, "EFECTIVO", new Date());
    await insertarVenta(700, "EFECTIVO", ayer);
    await insertarCobroTecnico(500, "TRANSFERENCIA", new Date(), "ENTREGADO");
    await insertarCobroTecnico(300, "TARJETA_CREDITO", ayer, "ENTREGADO");
    await insertarCobroTecnico(900, "TARJETA_CREDITO", new Date(), "FINALIZADO");

    const despues = await repo.ventasDelDia();

    expect(despues.cantidadVentas - antes.cantidadVentas).toBe(1);
    expect(despues.total - antes.total).toBe(1_500);
    expect(despues.efectivo - antes.efectivo).toBe(1_000);
    expect(despues.tarjetaCredito - antes.tarjetaCredito).toBe(0);
    expect(despues.transferencia - antes.transferencia).toBe(500);
  });
});
