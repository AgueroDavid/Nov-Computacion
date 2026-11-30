import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { Cliente } from "../../src/core/entities/cliente";
import { Empleado, RolEmpleado } from "../../src/core/entities/empleado";
import { EstadoOrden, OrdenTrabajo } from "../../src/core/entities/orden-trabajo";
import { Producto } from "../../src/core/entities/producto";
import { Dinero } from "../../src/core/shared/dinero";
import { MetodoPago } from "../../src/core/entities/venta";
import { crearPoolPruebas } from "../../src/infrastructure/database/pg-config";
import { OrdenTrabajoRepository } from "../../src/infrastructure/repositories/orden-trabajo.repository";

describe("Integración: OrdenTrabajoRepository con PostgreSQL", () => {
  let pool: Pool;
  let repository: OrdenTrabajoRepository;
  let cliente: Cliente;
  let tecnico: Empleado;
  let vendedor: Empleado;
  let repuesto: Producto;
  let codigoRepuesto: string;
  let codigoBarrasRepuesto: string;
  let clienteId: number;
  let tecnicoId: number;
  let vendedorId: number;

  beforeAll(() => {
    pool = crearPoolPruebas();
    repository = new OrdenTrabajoRepository(pool);
  });

  beforeEach(async () => {
    const dniPrueba = `IT${randomUUID().replaceAll("-", "").slice(0, 18)}`;
    codigoRepuesto = `REP-${randomUUID().slice(0, 8)}`;
    codigoBarrasRepuesto = `CB-${randomUUID().slice(0, 12)}`;
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const clienteResult = await client.query<{ id_cliente: number }>(
        `INSERT INTO cliente (dni, nombre, apellido, direccion, telefono, codigo_postal)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id_cliente`,
        [dniPrueba, "Cliente", "Integración", "Calle Test 1", "3515550000", "5000"],
      );
      const empleadoResult = await client.query<{ id_empleado: number }>(
        `INSERT INTO empleado (nombre, apellido, rol)
         VALUES ($1, $2, $3)
         RETURNING id_empleado`,
        ["Técnico", "Integración", "TECNICO"],
      );
      const vendedorResult = await client.query<{ id_empleado: number }>(
        `INSERT INTO empleado (nombre, apellido, rol)
         VALUES ($1, $2, $3)
         RETURNING id_empleado`,
        ["Vendedor", "Integración", "VENDEDOR"],
      );

      const clienteGenerado = clienteResult.rows[0]?.id_cliente;
      const tecnicoGenerado = empleadoResult.rows[0]?.id_empleado;
      const vendedorGenerado = vendedorResult.rows[0]?.id_empleado;
      if (
        clienteGenerado === undefined ||
        tecnicoGenerado === undefined ||
        vendedorGenerado === undefined
      ) {
        throw new Error("PostgreSQL no devolvió las identidades de prueba.");
      }

      clienteId = clienteGenerado;
      tecnicoId = tecnicoGenerado;
      vendedorId = vendedorGenerado;
      cliente = new Cliente(clienteId, {
        nombre: "Cliente",
        apellido: "Integración",
        dni: dniPrueba,
        direccion: "Calle Test 1",
        telefono: "3515550000",
        codigoPostal: "5000",
      });
      tecnico = new Empleado(tecnicoId, "Técnico", "Integración", RolEmpleado.TECNICO);
      vendedor = new Empleado(vendedorId, "Vendedor", "Integración", RolEmpleado.VENDEDOR);

      await client.query(
        `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
         VALUES ($1, $2, $3, $4, $5)`,
        [codigoRepuesto, codigoBarrasRepuesto, "SSD de prueba", 25_000, 5],
      );
      repuesto = new Producto(
        codigoRepuesto,
        "SSD de prueba",
        Dinero.desdeUnidades(25_000),
        5,
        codigoBarrasRepuesto,
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  });

  afterEach(async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `DELETE FROM historial_estados_orden
         WHERE id_orden IN (
           SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1
         )`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM historial_estado
         WHERE nro_orden IN (
           SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1
         )`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM cobro_orden
         WHERE nro_orden IN (
           SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1
         )`,
        [clienteId],
      );
      await client.query(
        `DELETE FROM repuesto_utilizado
         WHERE nro_orden IN (
           SELECT nro_orden FROM orden_trabajo WHERE id_cliente = $1
         )`,
        [clienteId],
      );
      await client.query("DELETE FROM orden_trabajo WHERE id_cliente = $1", [clienteId]);
      await client.query("DELETE FROM cliente WHERE id_cliente = $1", [clienteId]);
      await client.query("DELETE FROM empleado WHERE id_empleado = $1", [tecnicoId]);
      await client.query("DELETE FROM empleado WHERE id_empleado = $1", [vendedorId]);
      await client.query("DELETE FROM producto WHERE codigo_producto = $1", [codigoRepuesto]);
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

  test("guarda una orden, descuenta stock al agregar repuestos y la recupera", async () => {
    const fechaAproxSalida = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo de prueba",
      "El equipo no enciende",
      new Date(),
      null,
      null,
      fechaAproxSalida,
    );
    orden.costoManoObra = 5_000;

    expect(orden.estado).toBe(EstadoOrden.PENDIENTE);

    const idOrden = await repository.guardarOrden(orden);
    const pendiente = await repository.obtenerPorId(idOrden);
    expect(pendiente?.estado).toBe(EstadoOrden.PENDIENTE);
    expect(pendiente?.cliente.id).toBe(clienteId);
    expect(pendiente?.tecnicoAsignado.id).toBe(tecnicoId);

    pendiente!.cambiarEstado(EstadoOrden.EN_REPARACION);
    await repository.guardar(pendiente!);

    const enReparacion = await repository.obtenerPorId(idOrden);
    enReparacion!.agregarRepuesto(repuesto, 2);
    enReparacion!.registrarDiagnostico("Placa de video dañada", 45_000);
    expect(enReparacion!.calcularCostoTotal()).toBe(55_000);
    await repository.guardar(enReparacion!, { estadoEsperado: EstadoOrden.EN_REPARACION });

    const ordenRecuperada = await repository.obtenerPorId(idOrden);

    expect(ordenRecuperada).not.toBeNull();
    expect(ordenRecuperada?.estado).toBe(EstadoOrden.EN_REPARACION);
    expect(ordenRecuperada?.equipo).toBe("Notebook");
    expect(ordenRecuperada?.modelo).toBe("Modelo de prueba");
    expect(ordenRecuperada?.fallaReportada).toBe("El equipo no enciende");
    expect(ordenRecuperada?.costoManoObra).toBe(5_000);
    expect(ordenRecuperada?.calcularCostoTotal()).toBe(55_000);
    expect(ordenRecuperada?.repuestos).toHaveLength(1);
    expect(ordenRecuperada?.fechaAproxSalida?.getTime()).toBe(fechaAproxSalida.getTime());
    expect(ordenRecuperada?.diagnostico).toBe("Placa de video dañada");
    expect(ordenRecuperada?.presupuesto).toBe(45_000);

    const client = await pool.connect();
    try {
      const stockResult = await client.query<{ stock: number }>(
        `SELECT stock FROM producto WHERE codigo_producto = $1`,
        [codigoRepuesto],
      );
      expect(stockResult.rows[0]?.stock).toBe(3);
    } finally {
      client.release();
    }
  });

  test("actualiza el estado sin duplicar la orden ni volver a descontar repuestos", async () => {
    const ordenInicial = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo de prueba",
      "El equipo no enciende",
    );
    const idOrden = await repository.guardar(ordenInicial);

    const ordenEnReparacion = await repository.obtenerPorId(idOrden);
    expect(ordenEnReparacion).not.toBeNull();
    ordenEnReparacion!.cambiarEstado(EstadoOrden.EN_REPARACION);
    ordenEnReparacion!.agregarRepuesto(repuesto, 2);
    await repository.guardar(ordenEnReparacion!);

    const ordenFinalizada = await repository.obtenerPorId(idOrden);
    expect(ordenFinalizada).not.toBeNull();
    ordenFinalizada!.cambiarEstado(EstadoOrden.FINALIZADO);
    await repository.guardar(ordenFinalizada!);

    const recuperada = await repository.obtenerPorId(idOrden);
    expect(recuperada?.estado).toBe(EstadoOrden.FINALIZADO);
    expect(recuperada?.repuestos).toHaveLength(1);
    expect(recuperada?.calcularCostoTotal()).toBe(50_000);

    const client = await pool.connect();
    try {
      const ordenesResult = await client.query<{ cantidad: string }>(
        `SELECT COUNT(*)::TEXT AS cantidad
         FROM orden_trabajo
         WHERE nro_orden = $1`,
        [idOrden],
      );
      const historialResult = await client.query<{ cantidad: string }>(
        `SELECT COUNT(*)::TEXT AS cantidad
         FROM historial_estados_orden
         WHERE id_orden = $1`,
        [idOrden],
      );
      const stockResult = await client.query<{ stock: number }>(
        `SELECT stock FROM producto WHERE codigo_producto = $1`,
        [codigoRepuesto],
      );

      expect(Number(ordenesResult.rows[0]?.cantidad)).toBe(1);
      expect(Number(historialResult.rows[0]?.cantidad)).toBe(3);
      expect(stockResult.rows[0]?.stock).toBe(3);
    } finally {
      client.release();
    }
  });

  test("registra entrega y cobro en una única transacción manteniendo estado FINALIZADO y rechaza doble cobro", async () => {
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo de prueba",
      "El equipo no enciende",
      new Date(),
      null,
      vendedor,
    );
    const idOrden = await repository.guardar(orden);

    const enReparacion = await repository.obtenerPorId(idOrden);
    enReparacion!.cambiarEstado(EstadoOrden.EN_REPARACION);
    await repository.guardar(enReparacion!);

    const finalizada = await repository.obtenerPorId(idOrden);
    finalizada!.asignarCostoManoObra(15_000);
    finalizada!.cambiarEstado(EstadoOrden.FINALIZADO);
    await repository.guardar(finalizada!);

    const paraEntregar = await repository.obtenerPorId(idOrden);
    paraEntregar!.entregar(vendedor, MetodoPago.TRANSFERENCIA);
    await repository.guardarEntrega(paraEntregar!, MetodoPago.TRANSFERENCIA);

    const recuperada = await repository.obtenerPorId(idOrden);
    expect(recuperada?.estado).toBe(EstadoOrden.FINALIZADO);
    expect(recuperada?.metodoPagoEntrega).toBe(MetodoPago.TRANSFERENCIA);
    expect(recuperada?.vendedorEntrega?.id).toBe(vendedorId);
    expect(recuperada?.fechaEntrega).toBeInstanceOf(Date);

    // Un segundo intento de persistir entrega/cobro sobre la misma orden debe rechazarse
    await expect(
      repository.guardarEntrega(paraEntregar!, MetodoPago.EFECTIVO),
    ).rejects.toThrow("La orden ya fue entregada y cobrada.");

    const client = await pool.connect();
    try {
      const cobro = await client.query<{
        monto: string;
        metodo_pago: string;
        id_vendedor: number;
      }>(
        `SELECT monto, metodo_pago, id_vendedor FROM cobro_orden WHERE nro_orden = $1`,
        [idOrden],
      );
      const historial = await client.query<{ cantidad: string }>(
        `SELECT COUNT(*)::TEXT AS cantidad
         FROM historial_estados_orden
         WHERE id_orden = $1`,
        [idOrden],
      );
      const entrega = await client.query<{
        fecha_entrega: Date | null;
        id_vendedor_entrega: number | null;
      }>(
        `SELECT fecha_entrega, id_vendedor_entrega
         FROM orden_trabajo
         WHERE nro_orden = $1`,
        [idOrden],
      );

      expect(cobro.rows).toHaveLength(1);
      expect(Number(cobro.rows[0]?.monto)).toBe(15_000);
      expect(cobro.rows[0]?.metodo_pago).toBe("TRANSFERENCIA");
      expect(cobro.rows[0]?.id_vendedor).toBe(vendedorId);
      expect(Number(historial.rows[0]?.cantidad)).toBe(3);
      expect(entrega.rows[0]?.fecha_entrega).toBeTruthy();
      expect(entrega.rows[0]?.id_vendedor_entrega).toBe(vendedorId);
    } finally {
      client.release();
    }
  });

  test("revierte el repuesto y el costo si el stock es insuficiente", async () => {
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo de prueba",
      "El equipo no enciende",
      new Date(),
      null,
      vendedor,
    );
    const idOrden = await repository.guardar(orden);

    const enReparacion = await repository.obtenerPorId(idOrden);
    enReparacion!.cambiarEstado(EstadoOrden.EN_REPARACION);
    await repository.guardar(enReparacion!);

    await pool.query(
      `UPDATE producto SET stock = 1 WHERE codigo_producto = $1`,
      [codigoRepuesto],
    );

    const conRepuesto = await repository.obtenerPorId(idOrden);
    conRepuesto!.agregarRepuesto(repuesto, 2);
    await expect(
      repository.guardar(conRepuesto!, { estadoEsperado: EstadoOrden.EN_REPARACION }),
    ).rejects.toThrow("stock suficiente");

    const persistida = await pool.query<{ estado_actual: string; stock: number }>(
      `SELECT ot.estado_actual, p.stock
       FROM orden_trabajo ot
       INNER JOIN producto p ON p.codigo_producto = $2
       WHERE ot.nro_orden = $1`,
      [idOrden, codigoRepuesto],
    );
    const repuestos = await pool.query<{ cantidad: string }>(
      `SELECT COUNT(*)::TEXT AS cantidad FROM repuesto_utilizado WHERE nro_orden = $1`,
      [idOrden],
    );

    expect(persistida.rows[0]?.estado_actual).toBe(EstadoOrden.EN_REPARACION);
    expect(persistida.rows[0]?.stock).toBe(1);
    expect(Number(repuestos.rows[0]?.cantidad)).toBe(0);
  });

  test("persiste asociación opcional 0..1 con venta y bloquea modificaciones una vez finalizada", async () => {
    const ventaResult = await pool.query<{ nro_ticket: number }>(
      `INSERT INTO venta (subtotal, total, metodo_pago, id_empleado, id_cliente)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING nro_ticket`,
      [20_000, 20_000, "EFECTIVO", vendedorId, clienteId],
    );
    const nroTicket = ventaResult.rows[0]!.nro_ticket;

    try {
      const orden = new OrdenTrabajo(
        cliente,
        tecnico,
        "PC Escritorio",
        "Ryzen 5",
        "No da video",
        new Date(),
        null,
        vendedor,
      );
      orden.asociarVenta(nroTicket);
      const idOrden = await repository.guardar(orden);

      const enReparacion = await repository.obtenerPorId(idOrden);
      expect(enReparacion?.nroTicketVenta).toBe(nroTicket);

      enReparacion!.cambiarEstado(EstadoOrden.EN_REPARACION);
      await repository.guardar(enReparacion!);

      const paraFinalizar = await repository.obtenerPorId(idOrden);
      paraFinalizar!.finalizar(18_000);
      await repository.guardar(paraFinalizar!, { estadoEsperado: EstadoOrden.EN_REPARACION });

      const finalizada = await repository.obtenerPorId(idOrden);
      expect(finalizada?.estado).toBe(EstadoOrden.FINALIZADO);
      expect(finalizada?.costoManoObra).toBe(18_000);
      await expect(repository.guardar(finalizada!)).rejects.toThrow(
        "La orden está cerrada y no admite modificaciones.",
      );
    } finally {
      await pool.query("UPDATE orden_trabajo SET nro_ticket_venta = NULL WHERE id_cliente = $1", [
        clienteId,
      ]);
      await pool.query("DELETE FROM venta WHERE nro_ticket = $1", [nroTicket]);
    }
  });
});
