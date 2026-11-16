import { Pool } from "pg";
import { Dinero } from "../../src/core/shared/dinero";
import { Empleado, RolEmpleado } from "../../src/core/entities/empleado";
import { Producto } from "../../src/core/entities/producto";
import { DetalleVenta } from "../../src/core/entities/detalle-venta";
import {
  MetodoPago,
  Venta,
  type PoliticaComercial,
} from "../../src/core/entities/venta";
import { VentaRepository } from "../../src/infrastructure/repositories/venta.repository";

describe("Integración: VentaRepository con PostgreSQL Docker", () => {
  let pool: Pool;
  let repo: VentaRepository;
  let vendedorId: number;

  beforeAll(() => {
    pool = new Pool({
      host: process.env.PGHOST ?? "localhost",
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "nova_computacion",
      user: process.env.PGUSER ?? "nova_admin",
      password: process.env.PGPASSWORD ?? "nova_password",
    });
    repo = new VentaRepository(pool);
  });

  beforeEach(async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Se borran primero las tablas dependientes por sus claves foráneas.
      await client.query("DELETE FROM historial_estado");
      await client.query("DELETE FROM historial_estados_orden");
      await client.query("DELETE FROM repuesto_utilizado");
      await client.query("DELETE FROM cobro_orden");
      await client.query("DELETE FROM orden_trabajo");
      await client.query("DELETE FROM detalle_venta");
      await client.query("DELETE FROM venta");
      await client.query("DELETE FROM producto");
      await client.query("DELETE FROM cliente");
      await client.query("DELETE FROM empleado");

      // id_empleado es GENERATED ALWAYS AS IDENTITY; usar el id realmente generado.
      const empleadoResult = await client.query<{ id_empleado: number }>(
        `INSERT INTO empleado (nombre, apellido, rol)
         VALUES ($1, $2, $3)
         RETURNING id_empleado`,
        ["Angel", "Agüero", "VENDEDOR"],
      );
      const idGenerado = empleadoResult.rows[0]?.id_empleado;
      if (idGenerado === undefined) {
        throw new Error("PostgreSQL no devolvió el id del empleado sembrado.");
      }
      vendedorId = idGenerado;

      await client.query(
        `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
         VALUES ($1, $2, $3, $4, $5)`,
        ["P001", "7790000000013", "Memoria RAM 16GB", 50_000, 10],
      );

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

  test("guarda la venta, sus detalles y descuenta el stock en una transacción", async () => {
    // Arrange: subtotal de 100.000 por dos unidades de 50.000.
    const vendedor = new Empleado(
      vendedorId,
      "Angel",
      "Agüero",
      RolEmpleado.VENDEDOR,
    );
    const producto = new Producto(
      "P001",
      "Memoria RAM 16GB",
      Dinero.desdeUnidades(50_000),
      10,
    );
    const venta = new Venta(1, new Date(), vendedor);
    const detalle = new DetalleVenta(
      null,
      producto,
      2,
      producto.precioActual,
    );
    venta.agregarDetalle(detalle);

    const politica: PoliticaComercial = {
      descuentoEfectivoPorcentaje: 10,
      descuentoEmpleadoPorcentaje: 20,
      interesTarjetaPorcentaje: 0,
    };

    // Confirmar el pago deja la venta en PAGADA y calcula un total de 90.000.
    venta.confirmarPago(MetodoPago.EFECTIVO, politica);

    // Act
    await repo.guardarVenta(venta);

    // Assert: verificar los datos persistidos con los nombres de init.sql.
    const client = await pool.connect();
    try {
      const resVenta = await client.query<{
        nro_ticket: number;
        total: string;
        metodo_pago: string;
        descuento: string;
      }>(
        `SELECT nro_ticket, total, metodo_pago, descuento
         FROM venta`,
      );

      expect(resVenta.rows).toHaveLength(1);
      expect(Number(resVenta.rows[0]?.total)).toBe(90_000);
      expect(resVenta.rows[0]?.metodo_pago).toBe("EFECTIVO");
      expect(Number(resVenta.rows[0]?.descuento)).toBe(10_000);

      const resDetalle = await client.query<{
        nro_ticket: number;
        codigo_producto: string;
        cantidad: number;
      }>(
        `SELECT nro_ticket, codigo_producto, cantidad
         FROM detalle_venta`,
      );

      expect(resDetalle.rows).toHaveLength(1);
      expect(resDetalle.rows[0]?.nro_ticket).toBe(resVenta.rows[0]?.nro_ticket);
      expect(resDetalle.rows[0]?.codigo_producto).toBe("P001");
      expect(resDetalle.rows[0]?.cantidad).toBe(2);

      const resProducto = await client.query<{ stock: number }>(
        `SELECT stock
         FROM producto
         WHERE codigo_producto = $1`,
        ["P001"],
      );

      expect(resProducto.rows[0]?.stock).toBe(8);
    } finally {
      client.release();
    }
  });

  test("registra la venta y permite que el stock quede negativo si falta inventario", async () => {
    const vendedor = new Empleado(vendedorId, "Angel", "Agüero", RolEmpleado.VENDEDOR);
    // El agregado tiene una lectura de stock desactualizada; PostgreSQL debe
    // volver a validar la existencia atómicamente dentro de la transacción.
    const producto = new Producto(
      "P001",
      "Memoria RAM 16GB",
      Dinero.desdeUnidades(50_000),
      20,
      "7790000000013",
    );
    const venta = new Venta(2, new Date(), vendedor);
    venta.agregarProducto(producto, 11);
    venta.confirmarPago(MetodoPago.EFECTIVO, {
      descuentoEfectivoPorcentaje: 10,
      descuentoEmpleadoPorcentaje: 20,
      interesTarjetaPorcentaje: 0,
    });

    const nroTicket = await repo.guardarVenta(venta);

    const client = await pool.connect();
    try {
      const ventas = await client.query<{ cantidad: string }>(
        "SELECT COUNT(*)::TEXT AS cantidad FROM venta",
      );
      const productoPersistido = await client.query<{ stock: number }>(
        "SELECT stock FROM producto WHERE codigo_producto = $1",
        ["P001"],
      );

      expect(nroTicket).toEqual(expect.any(Number));
      expect(Number(ventas.rows[0]?.cantidad)).toBe(1);
      expect(productoPersistido.rows[0]?.stock).toBe(-1);
    } finally {
      client.release();
    }
  });

  test("revierte la venta completa si el producto no existe", async () => {
    const vendedor = new Empleado(vendedorId, "Angel", "Agüero", RolEmpleado.VENDEDOR);
    const productoInexistente = new Producto(
      "NO-EXISTE",
      "Producto no cargado",
      Dinero.desdeUnidades(1_000),
      10,
    );
    const venta = new Venta(3, new Date(), vendedor);
    venta.agregarProducto(productoInexistente, 1);
    venta.confirmarPago(MetodoPago.EFECTIVO, {
      descuentoEfectivoPorcentaje: 10,
      descuentoEmpleadoPorcentaje: 20,
      interesTarjetaPorcentaje: 0,
    });

    await expect(repo.guardarVenta(venta)).rejects.toThrow("No existe el producto NO-EXISTE");

    const client = await pool.connect();
    try {
      const ventas = await client.query<{ cantidad: string }>(
        "SELECT COUNT(*)::TEXT AS cantidad FROM venta",
      );
      const detalles = await client.query<{ cantidad: string }>(
        "SELECT COUNT(*)::TEXT AS cantidad FROM detalle_venta",
      );
      const productoPersistido = await client.query<{ stock: number }>(
        "SELECT stock FROM producto WHERE codigo_producto = $1",
        ["P001"],
      );

      expect(Number(ventas.rows[0]?.cantidad)).toBe(0);
      expect(Number(detalles.rows[0]?.cantidad)).toBe(0);
      expect(productoPersistido.rows[0]?.stock).toBe(10);
    } finally {
      client.release();
    }
  });
});
