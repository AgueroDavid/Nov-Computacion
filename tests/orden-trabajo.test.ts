import { Cliente } from "../src/core/entities/cliente";
import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { EstadoOrden, OrdenTrabajo } from "../src/core/entities/orden-trabajo";
import { Producto } from "../src/core/entities/producto";
import { Dinero } from "../src/core/shared/dinero";
import { MetodoPago } from "../src/core/entities/venta";

const cliente = new Cliente(1, {
  nombre: "María",
  apellido: "Pérez",
  dni: "30111222",
  direccion: "Calle 123",
  telefono: "3515550101",
  codigoPostal: "5000",
});

const tecnico = new Empleado(2, "Carlos", "Técnico", RolEmpleado.TECNICO);

function crearOrdenTrabajo(
  clienteOrden: Cliente | null = cliente,
  tecnicoAsignado: Empleado | null = tecnico,
  fallaReportada: string | null = "El equipo no enciende",
  equipo: string | null = "Notebook",
  modelo: string | null = "Modelo X",
): OrdenTrabajo {
  return new OrdenTrabajo(
    clienteOrden as Cliente,
    tecnicoAsignado as Empleado,
    equipo as string,
    modelo as string,
    fallaReportada as string,
  );
}

describe("OrdenTrabajo - Modelo de Dominio", () => {
  test("inicia pendiente con costo de mano de obra cero y los datos requeridos", () => {
    const orden = crearOrdenTrabajo();

    expect(orden.estado).toBe(EstadoOrden.PENDIENTE);
    expect(orden.costoManoObra).toBe(0);
    expect(orden.cliente).toBe(cliente);
    expect(orden.tecnicoAsignado).toBe(tecnico);
    expect(orden.equipo).toBe("Notebook");
    expect(orden.modelo).toBe("Modelo X");
    expect(orden.fallaReportada).toBe("El equipo no enciende");
  });

  test("requiere cliente, técnico asignado y falla reportada", () => {
    expect(() => crearOrdenTrabajo(null, tecnico, "No enciende")).toThrow();
    expect(() => crearOrdenTrabajo(cliente, null, "No enciende")).toThrow();
    expect(() => crearOrdenTrabajo(cliente, tecnico, "  ")).toThrow();
    expect(() => crearOrdenTrabajo(cliente, tecnico, "No enciende", "", "Modelo X")).toThrow();
    expect(() => crearOrdenTrabajo(cliente, tecnico, "No enciende", "Notebook", "  ")).toThrow();
  });

  test("permite iniciar la reparación desde PENDIENTE", () => {
    const orden = crearOrdenTrabajo();

    expect(() => orden.cambiarEstado(EstadoOrden.EN_REPARACION)).not.toThrow();
    expect(orden.estado).toBe(EstadoOrden.EN_REPARACION);
  });

  test("rechaza pasar directamente de PENDIENTE a FINALIZADO y no permite transiciones desde FINALIZADO", () => {
    const orden = crearOrdenTrabajo();

    expect(() => orden.cambiarEstado(EstadoOrden.FINALIZADO)).toThrow();
    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.cambiarEstado(EstadoOrden.FINALIZADO);
    expect(() => orden.cambiarEstado(EstadoOrden.PENDIENTE)).toThrow();
    expect(() => orden.cambiarEstado(EstadoOrden.EN_REPARACION)).toThrow();
  });

  test("agrega repuestos y calcula el costo de mano de obra más los repuestos", () => {
    const orden = crearOrdenTrabajo();
    const repuesto = new Producto(
      "REP-001",
      "Unidad SSD",
      Dinero.desdeUnidades(25_000),
      10,
    );

    orden.asignarCostoManoObra(10_000);
    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.agregarRepuesto(repuesto, 2);

    expect(orden.calcularCostoTotal()).toBe(60_000);
  });

  test("solo permite agregar repuestos con la orden EN_REPARACION", () => {
    const orden = crearOrdenTrabajo();
    const repuesto = new Producto("REP-001", "Unidad SSD", Dinero.desdeUnidades(25_000), 10);

    expect(() => orden.agregarRepuesto(repuesto, 1)).toThrow(
      "Solo se pueden agregar repuestos a una orden EN_REPARACION.",
    );

    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.cambiarEstado(EstadoOrden.FINALIZADO);
    expect(() => orden.agregarRepuesto(repuesto, 1)).toThrow(
      "Solo se pueden agregar repuestos a una orden EN_REPARACION.",
    );
  });

  test("registra diagnóstico y presupuesto únicamente durante la reparación", () => {
    const orden = crearOrdenTrabajo();

    expect(() => orden.registrarDiagnostico("Placa dañada", 45_000)).toThrow(
      "El diagnóstico solo puede registrarse con la orden EN_REPARACION.",
    );

    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.registrarDiagnostico("Placa dañada", 45_000);

    expect(orden.diagnostico).toBe("Placa dañada");
    expect(orden.presupuesto).toBe(45_000);
    expect(() => orden.registrarDiagnostico("  ", 1)).toThrow("obligatorio");
    expect(() => orden.registrarDiagnostico("Diagnóstico", -1)).toThrow(
      "número no negativo",
    );
  });

  test("rechaza una fecha aproximada de salida anterior a la recepción", () => {
    const recepcion = new Date("2026-11-10T10:00:00.000Z");
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo X",
      "No enciende",
      recepcion,
    );

    expect(() => orden.asignarFechaAproxSalida(new Date("2026-11-09T10:00:00.000Z")))
      .toThrow("no puede ser anterior");
    orden.asignarFechaAproxSalida(new Date("2026-11-12T10:00:00.000Z"));
    expect(orden.fechaAproxSalida).toBeInstanceOf(Date);
  });

  test("solo un vendedor puede entregar una orden finalizada, manteniendo estado FINALIZADO y bloqueando doble cobro", () => {
    const vendedor = new Empleado(3, "Lucía", "Vendedora", RolEmpleado.VENDEDOR);
    const orden = crearOrdenTrabajo();

    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.cambiarEstado(EstadoOrden.FINALIZADO);

    expect(() => orden.entregar(tecnico, MetodoPago.EFECTIVO)).toThrow(
      "Solo un empleado con rol vendedor",
    );
    expect(() => orden.entregar(vendedor, MetodoPago.EFECTIVO)).not.toThrow();
    expect(orden.estado).toBe(EstadoOrden.FINALIZADO);
    expect(orden.vendedorEntrega).toBe(vendedor);
    expect(orden.metodoPagoEntrega).toBe(MetodoPago.EFECTIVO);
    expect(orden.fechaEntrega).toBeInstanceOf(Date);

    expect(() => orden.entregar(vendedor, MetodoPago.TRANSFERENCIA)).toThrow(
      "La orden ya fue entregada y cobrada.",
    );
  });

  test("no permite entregar una orden que no está finalizada", () => {
    const vendedor = new Empleado(3, "Lucía", "Vendedora", RolEmpleado.VENDEDOR);
    const orden = crearOrdenTrabajo();

    expect(() => orden.entregar(vendedor, MetodoPago.EFECTIVO)).toThrow(
      "Solo se puede entregar una orden en estado FINALIZADO.",
    );
  });

  test("finalizar exige orden EN_REPARACION y costo de mano de obra mayor a cero", () => {
    const orden = crearOrdenTrabajo();

    expect(() => orden.finalizar(15_000)).toThrow(
      "Solo se puede finalizar una orden en estado EN_REPARACION.",
    );

    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    expect(() => orden.finalizar(0)).toThrow("mayor a cero");
    expect(() => orden.finalizar(-100)).toThrow("mayor a cero");
    expect(() => orden.finalizar(Number.NaN)).toThrow("mayor a cero");

    orden.finalizar(15_000);
    expect(orden.estado).toBe(EstadoOrden.FINALIZADO);
    expect(orden.costoManoObra).toBe(15_000);
  });

  test("bloquea ediciones cuando la orden está FINALIZADO (antes y después del retiro)", () => {
    const otroTecnico = new Empleado(4, "Laura", "Técnica", RolEmpleado.TECNICO);
    const vendedor = new Empleado(3, "Lucía", "Vendedora", RolEmpleado.VENDEDOR);
    const orden = crearOrdenTrabajo();
    orden.cambiarEstado(EstadoOrden.EN_REPARACION);
    orden.finalizar(12_000);

    expect(() => orden.asignarTecnico(otroTecnico)).toThrow("cerrada y no admite modificaciones");
    expect(() => orden.asignarCostoManoObra(20_000)).toThrow("cerrada y no admite modificaciones");
    expect(() => orden.asignarFechaAproxSalida(new Date(Date.now() + 86_400_000))).toThrow(
      "cerrada y no admite modificaciones",
    );

    orden.entregar(vendedor, MetodoPago.EFECTIVO);
    expect(() => orden.asignarTecnico(otroTecnico)).toThrow("cerrada y no admite modificaciones");
    expect(() => orden.asignarCostoManoObra(20_000)).toThrow("cerrada y no admite modificaciones");
  });

  test("permite asociar opcionalmente una venta (0..1) sin sobrescribirla", () => {
    const orden = crearOrdenTrabajo();

    expect(orden.nroTicketVenta).toBeNull();
    expect(() => orden.asociarVenta(0)).toThrow("entero positivo");
    orden.asociarVenta(105);
    expect(orden.nroTicketVenta).toBe(105);
    expect(() => orden.asociarVenta(106)).toThrow("ya tiene una venta asociada");
  });
});
