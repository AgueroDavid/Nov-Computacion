import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { crearPoolPruebas } from "../../src/infrastructure/database/pg-config";
import { ReportesRepository } from "../../src/infrastructure/repositories/reportes.repository";

describe("Integración: ReportesRepository con PostgreSQL Docker", () => {
  let pool: Pool;
  let repo: ReportesRepository;
  let clienteId: number;
  let tecnicoId: number;
  let vendedorId: number;

  beforeAll(() => {
    pool = crearPoolPruebas();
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
    cobrada: boolean,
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
        "FINALIZADO",
        clienteId,
        tecnicoId,
        cobrada ? vendedorId : null,
        cobrada ? fechaEntrega : null,
      ],
    );
    const nroOrden = orden.rows[0]!.nro_orden;

    if (cobrada) {
      await pool.query(
        `INSERT INTO cobro_orden (nro_orden, id_vendedor, monto, metodo_pago, fecha)
         VALUES ($1, $2, $3, $4, $5)`,
        [nroOrden, vendedorId, importe, metodoPago, fechaEntrega],
      );
    }
  }

  test("consolida ventas y cobros técnicos del día por método de pago", async () => {
    const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const antes = await repo.ventasDelDia();

    await insertarVenta(1_000, "EFECTIVO", new Date());
    await insertarVenta(700, "EFECTIVO", ayer);
    await insertarCobroTecnico(500, "TRANSFERENCIA", new Date(), true);
    await insertarCobroTecnico(300, "TARJETA_CREDITO", ayer, true);
    await insertarCobroTecnico(900, "TARJETA_CREDITO", new Date(), false);

    const despues = await repo.ventasDelDia();

    expect(despues.cantidadVentas - antes.cantidadVentas).toBe(1);
    expect(despues.total - antes.total).toBe(1_500);
    expect(despues.efectivo - antes.efectivo).toBe(1_000);
    expect(despues.tarjetaCredito - antes.tarjetaCredito).toBe(0);
    expect(despues.transferencia - antes.transferencia).toBe(500);
  });

  test("filtra por fecha explícita y clasifica registros nocturnos (23:30 hs UTC-3) en el día local argentino", async () => {
    const fechaObjetivo = "2024-07-15";
    const fechaSiguiente = "2024-07-16";
    const antesObjetivo = await repo.ventasDelDia(fechaObjetivo);
    const antesSiguiente = await repo.ventasDelDia(fechaSiguiente);

    // 23:30 hs en Argentina equivale a 02:30 UTC del 2024-07-16.
    const nocheArgentina = new Date("2024-07-15T23:30:00-03:00");
    const madrugadaSiguienteArgentina = new Date("2024-07-16T00:15:00-03:00");

    await insertarVenta(1_200, "EFECTIVO", nocheArgentina);
    await insertarCobroTecnico(800, "TRANSFERENCIA", nocheArgentina, true);
    await insertarVenta(450, "TARJETA_CREDITO", madrugadaSiguienteArgentina);

    const reporteObjetivo = await repo.ventasDelDia(fechaObjetivo);
    const reporteSiguiente = await repo.ventasDelDia(fechaSiguiente);

    expect(reporteObjetivo.fecha).toBe(fechaObjetivo);
    expect(reporteObjetivo.cantidadVentas - antesObjetivo.cantidadVentas).toBe(1);
    expect(reporteObjetivo.total - antesObjetivo.total).toBe(2_000);
    expect(reporteObjetivo.efectivo - antesObjetivo.efectivo).toBe(1_200);
    expect(reporteObjetivo.transferencia - antesObjetivo.transferencia).toBe(800);

    expect(reporteSiguiente.fecha).toBe(fechaSiguiente);
    expect(reporteSiguiente.cantidadVentas - antesSiguiente.cantidadVentas).toBe(1);
    expect(reporteSiguiente.total - antesSiguiente.total).toBe(450);
    expect(reporteSiguiente.tarjetaCredito - antesSiguiente.tarjetaCredito).toBe(450);
  });

  test("unifica ventas y cobros técnicos por mes completo respetando el cruce de mes nocturno en UTC-3", async () => {
    const mesAnterior = "2024-06";
    const mesSiguiente = "2024-07";
    const antesJunio = await repo.ventasDelMes(mesAnterior);
    const antesJulio = await repo.ventasDelMes(mesSiguiente);

    // 30/06 a las 23:30 hs Argentina equivale a 01/07 02:30 UTC: debe computarse en 2024-06.
    const cierreJunioArgentina = new Date("2024-06-30T23:30:00-03:00");
    const inicioJulioArgentina = new Date("2024-07-01T00:10:00-03:00");

    await insertarVenta(10_000, "EFECTIVO", cierreJunioArgentina);
    await insertarCobroTecnico(6_000, "TRANSFERENCIA", cierreJunioArgentina, true);
    await insertarVenta(4_000, "TARJETA_CREDITO", inicioJulioArgentina);
    await insertarCobroTecnico(3_500, "EFECTIVO", inicioJulioArgentina, false);

    const reporteJunio = await repo.ventasDelMes(mesAnterior);
    const reporteJulio = await repo.ventasDelMes(mesSiguiente);

    expect(reporteJunio.mes).toBe(mesAnterior);
    expect(reporteJunio.cantidadOperaciones - antesJunio.cantidadOperaciones).toBe(2);
    expect(reporteJunio.total - antesJunio.total).toBe(16_000);
    expect(reporteJunio.efectivo - antesJunio.efectivo).toBe(10_000);
    expect(reporteJunio.transferencia - antesJunio.transferencia).toBe(6_000);

    expect(reporteJulio.mes).toBe(mesSiguiente);
    expect(reporteJulio.cantidadOperaciones - antesJulio.cantidadOperaciones).toBe(1);
    expect(reporteJulio.total - antesJulio.total).toBe(4_000);
    expect(reporteJulio.tarjetaCredito - antesJulio.tarjetaCredito).toBe(4_000);
  });

  test("contabiliza trabajos técnicos solo en los 3 estados oficiales (PENDIENTE, EN_REPARACION, FINALIZADO)", async () => {
    await insertarCobroTecnico(2_500, "EFECTIVO", new Date(), true);
    await insertarCobroTecnico(1_500, "TRANSFERENCIA", new Date(), false);

    const trabajos = await repo.trabajosTecnicos();
    const filaTecnico = trabajos.find((item) => item.idEmpleado === tecnicoId);

    expect(filaTecnico).toBeDefined();
    expect(filaTecnico?.totalOrdenes).toBe(2);
    expect(filaTecnico?.pendientes).toBe(0);
    expect(filaTecnico?.enReparacion).toBe(0);
    expect(filaTecnico?.finalizadas).toBe(2);
    expect(filaTecnico?.importeTotal).toBe(4_000);
    expect("entregadas" in (filaTecnico ?? {})).toBe(false);
  });
});
