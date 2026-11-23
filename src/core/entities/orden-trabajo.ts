import { Empleado, RolEmpleado } from "./empleado";
import { Cliente } from "./cliente";
import { Producto } from "./producto";
import { MetodoPago } from "./venta";

export enum EstadoOrden {
  PENDIENTE = "PENDIENTE",
  EN_REPARACION = "EN_REPARACION",
  FINALIZADO = "FINALIZADO",
  ENTREGADO = "ENTREGADO",
}

/** Estados del modelo anterior, conservados para compatibilidad con HistorialEstado. */
export enum EstadoOrdenTrabajo {
  RECIBIDA = "RECIBIDA",
  DIAGNOSTICADA = "DIAGNOSTICADA",
  REPARADA = "REPARADA",
  ENTREGADA = "ENTREGADA",
}

export interface RepuestoUtilizado {
  readonly producto: Producto;
  readonly cantidad: number;
}

/** Entidad de dominio que coordina la reparación de un equipo. */
export class OrdenTrabajo {
  private estadoActual = EstadoOrden.PENDIENTE;
  private costoManoObraActual = 0;
  private repuestosUtilizados: RepuestoUtilizado[] = [];
  private tecnicoActual: Empleado;
  private vendedorRegistroActual: Empleado | null;
  private vendedorEntregaActual: Empleado | null = null;
  private metodoPagoEntregaActual: MetodoPago | null = null;
  private fechaEntregaActual: Date | null = null;
  private fechaAproxSalidaActual: Date | null = null;
  private diagnosticoActual: string | null = null;
  private presupuestoActual: number | null = null;
  private nroTicketVentaActual: number | null = null;
  readonly fechaCreacion: Date;
  private numeroOrdenActual: number | null;

  constructor(
    readonly cliente: Cliente,
    tecnicoAsignado: Empleado,
    readonly equipo: string,
    readonly modelo: string,
    readonly fallaReportada: string,
    fechaCreacion: Date = new Date(),
    nroOrden: number | null = null,
    vendedorRegistro: Empleado | null = null,
    fechaAproxSalida: Date | null = null,
  ) {
    if (!cliente) throw new Error("La orden de trabajo requiere un cliente.");
    if (!tecnicoAsignado) throw new Error("La orden de trabajo requiere un técnico asignado.");
    if (tecnicoAsignado.rol !== RolEmpleado.TECNICO) {
      throw new Error("El empleado asignado a la orden debe tener el rol de técnico.");
    }
    if (vendedorRegistro !== null && vendedorRegistro.rol !== RolEmpleado.VENDEDOR) {
      throw new Error("El empleado que registra la orden debe tener el rol de vendedor.");
    }
    if (!equipo?.trim()) throw new Error("El equipo es obligatorio.");
    if (!modelo?.trim()) throw new Error("El modelo del equipo es obligatorio.");
    if (!fallaReportada?.trim()) {
      throw new Error("La falla reportada es obligatoria.");
    }
    if (Number.isNaN(fechaCreacion.getTime())) {
      throw new RangeError("La fecha de creación de la orden no es válida.");
    }
    if (nroOrden !== null && (!Number.isInteger(nroOrden) || nroOrden <= 0)) {
      throw new RangeError("El número de orden debe ser un entero positivo.");
    }

    if (fechaAproxSalida !== null && Number.isNaN(fechaAproxSalida.getTime())) {
      throw new RangeError("La fecha aproximada de salida no es válida.");
    }
    if (fechaAproxSalida !== null && fechaAproxSalida < fechaCreacion) {
      throw new RangeError("La fecha aproximada de salida no puede ser anterior a la recepción.");
    }

    this.fechaCreacion = new Date(fechaCreacion);
    this.numeroOrdenActual = nroOrden;
    this.tecnicoActual = tecnicoAsignado;
    this.vendedorRegistroActual = vendedorRegistro;
    this.fechaAproxSalidaActual = fechaAproxSalida === null ? null : new Date(fechaAproxSalida);
  }

  get tecnicoAsignado(): Empleado {
    return this.tecnicoActual;
  }

  get vendedorRegistro(): Empleado | null {
    return this.vendedorRegistroActual;
  }

  get vendedorEntrega(): Empleado | null {
    return this.vendedorEntregaActual;
  }

  get metodoPagoEntrega(): MetodoPago | null {
    return this.metodoPagoEntregaActual;
  }

  get fechaEntrega(): Date | null {
    return this.fechaEntregaActual;
  }

  get fechaAproxSalida(): Date | null {
    return this.fechaAproxSalidaActual;
  }

  get diagnostico(): string | null {
    return this.diagnosticoActual;
  }

  get presupuesto(): number | null {
    return this.presupuestoActual;
  }

  get nroTicketVenta(): number | null {
    return this.nroTicketVentaActual;
  }

  private exigirEditable(): void {
    if (
      this.estadoActual === EstadoOrden.FINALIZADO ||
      this.estadoActual === EstadoOrden.ENTREGADO
    ) {
      throw new Error("La orden está cerrada y no admite modificaciones.");
    }
  }

  asignarFechaAproxSalida(fecha: Date | null): void {
    this.exigirEditable();
    if (fecha !== null && Number.isNaN(fecha.getTime())) {
      throw new RangeError("La fecha aproximada de salida no es válida.");
    }
    if (fecha !== null && fecha < this.fechaCreacion) {
      throw new RangeError("La fecha aproximada de salida no puede ser anterior a la recepción.");
    }
    this.fechaAproxSalidaActual = fecha === null ? null : new Date(fecha);
  }

  /** Registra el diagnóstico y presupuesto del técnico durante la reparación. */
  registrarDiagnostico(diagnostico: string, presupuesto: number): void {
    if (this.estadoActual !== EstadoOrden.EN_REPARACION) {
      throw new Error("El diagnóstico solo puede registrarse con la orden EN_REPARACION.");
    }
    if (!diagnostico?.trim()) {
      throw new Error("El diagnóstico es obligatorio.");
    }
    if (!Number.isFinite(presupuesto) || presupuesto < 0) {
      throw new RangeError("El presupuesto debe ser un número no negativo.");
    }
    this.diagnosticoActual = diagnostico.trim();
    this.presupuestoActual = presupuesto;
  }

  asignarTecnico(tecnico: Empleado): void {
    this.exigirEditable();
    if (!tecnico) throw new Error("La orden requiere un técnico asignado.");
    if (tecnico.rol !== RolEmpleado.TECNICO) {
      throw new Error("El empleado asignado a la orden debe tener el rol de técnico.");
    }
    this.tecnicoActual = tecnico;
  }

  asociarVenta(nroTicket: number): void {
    if (!Number.isInteger(nroTicket) || nroTicket <= 0) {
      throw new RangeError("El número de ticket de venta debe ser un entero positivo.");
    }
    if (this.nroTicketVentaActual !== null && this.nroTicketVentaActual !== nroTicket) {
      throw new Error("La orden ya tiene una venta asociada.");
    }
    this.nroTicketVentaActual = nroTicket;
  }

  get nroOrden(): number | null {
    return this.numeroOrdenActual;
  }

  /** Asigna la identidad generada por persistencia una única vez. */
  asignarNumeroOrden(nroOrden: number): void {
    if (!Number.isInteger(nroOrden) || nroOrden <= 0) {
      throw new RangeError("El número de orden debe ser un entero positivo.");
    }
    if (this.numeroOrdenActual !== null && this.numeroOrdenActual !== nroOrden) {
      throw new Error("No se puede reemplazar la identidad de una orden persistida.");
    }
    this.numeroOrdenActual = nroOrden;
  }

  get estado(): EstadoOrden {
    return this.estadoActual;
  }

  get costoManoObra(): number {
    return this.costoManoObraActual;
  }

  set costoManoObra(costo: number) {
    this.exigirEditable();
    if (!Number.isFinite(costo) || costo < 0) {
      throw new RangeError("El costo de mano de obra debe ser un número no negativo.");
    }
    this.costoManoObraActual = costo;
  }

  asignarCostoManoObra(costo: number): void {
    this.costoManoObra = costo;
  }

  /** Sella el costo de mano de obra (> 0) y cierra la reparación pasando a FINALIZADO. */
  finalizar(costoManoObra: number): void {
    if (this.estadoActual !== EstadoOrden.EN_REPARACION) {
      throw new Error("Solo se puede finalizar una orden en estado EN_REPARACION.");
    }
    if (!Number.isFinite(costoManoObra) || costoManoObra <= 0) {
      throw new RangeError("El costo de mano de obra debe ser un número mayor a cero.");
    }
    this.costoManoObraActual = costoManoObra;
    this.cambiarEstado(EstadoOrden.FINALIZADO);
  }

  get repuestos(): readonly RepuestoUtilizado[] {
    return this.repuestosUtilizados.map((repuesto) => ({ ...repuesto }));
  }

  cambiarEstado(nuevoEstado: EstadoOrden): void {
    const transicionesPermitidas: Record<EstadoOrden, readonly EstadoOrden[]> = {
      [EstadoOrden.PENDIENTE]: [EstadoOrden.EN_REPARACION],
      [EstadoOrden.EN_REPARACION]: [EstadoOrden.FINALIZADO],
      [EstadoOrden.FINALIZADO]: [EstadoOrden.ENTREGADO],
      [EstadoOrden.ENTREGADO]: [],
    };

    if (!transicionesPermitidas[this.estadoActual].includes(nuevoEstado)) {
      throw new Error(
        `Transición de estado inválida: ${this.estadoActual} -> ${nuevoEstado}.`,
      );
    }

    this.estadoActual = nuevoEstado;
  }

  /** Cierra el ciclo de vida de la orden con el cobro y la entrega del equipo. */
  entregar(
    vendedor: Empleado,
    metodoPago: MetodoPago,
    fechaEntrega: Date = new Date(),
  ): void {
    if (!vendedor) throw new Error("La entrega requiere un vendedor responsable.");
    if (!vendedor.esVendedor()) {
      throw new Error("Solo un empleado con rol vendedor puede registrar la entrega y el cobro.");
    }
    if (!Object.values(MetodoPago).includes(metodoPago)) {
      throw new Error(`Método de pago no soportado: ${metodoPago}.`);
    }
    if (this.estadoActual !== EstadoOrden.FINALIZADO) {
      throw new Error("Solo se puede entregar una orden en estado FINALIZADO.");
    }
    if (Number.isNaN(fechaEntrega.getTime())) {
      throw new RangeError("La fecha de entrega no es válida.");
    }

    this.vendedorEntregaActual = vendedor;
    this.metodoPagoEntregaActual = metodoPago;
    this.fechaEntregaActual = new Date(fechaEntrega);
    this.cambiarEstado(EstadoOrden.ENTREGADO);
  }

  /**
   * Restaura datos que ya fueron validados y persistidos por el repositorio.
   * No dispara transiciones de estado para no alterar el historial al hidratar.
   */
  restaurarDatosPersistidos(datos: {
    diagnostico: string | null;
    presupuesto: number | null;
    vendedorEntrega: Empleado | null;
    metodoPagoEntrega: MetodoPago | null;
    fechaEntrega: Date | null;
    nroTicketVenta?: number | null;
  }): void {
    if (datos.diagnostico !== null && !datos.diagnostico.trim()) {
      throw new Error("El diagnóstico persistido no puede estar vacío.");
    }
    if (datos.presupuesto !== null &&
        (!Number.isFinite(datos.presupuesto) || datos.presupuesto < 0)) {
      throw new RangeError("El presupuesto persistido debe ser no negativo.");
    }
    if (datos.vendedorEntrega !== null && !datos.vendedorEntrega.esVendedor()) {
      throw new Error("El vendedor de entrega persistido debe tener rol VENDEDOR.");
    }
    if (datos.metodoPagoEntrega !== null &&
        !Object.values(MetodoPago).includes(datos.metodoPagoEntrega)) {
      throw new Error("El método de pago persistido no es válido.");
    }
    if (datos.fechaEntrega !== null && Number.isNaN(datos.fechaEntrega.getTime())) {
      throw new RangeError("La fecha de entrega persistida no es válida.");
    }
    if (
      datos.nroTicketVenta !== undefined &&
      datos.nroTicketVenta !== null &&
      (!Number.isInteger(datos.nroTicketVenta) || datos.nroTicketVenta <= 0)
    ) {
      throw new RangeError("El número de ticket de venta persistido no es válido.");
    }

    this.diagnosticoActual = datos.diagnostico?.trim() ?? null;
    this.presupuestoActual = datos.presupuesto;
    this.vendedorEntregaActual = datos.vendedorEntrega;
    this.metodoPagoEntregaActual = datos.metodoPagoEntrega;
    this.fechaEntregaActual = datos.fechaEntrega === null ? null : new Date(datos.fechaEntrega);
    this.nroTicketVentaActual = datos.nroTicketVenta ?? null;
  }

  agregarRepuesto(producto: Producto, cantidad: number): void {
    if (this.estadoActual !== EstadoOrden.EN_REPARACION) {
      throw new Error("Solo se pueden agregar repuestos a una orden EN_REPARACION.");
    }
    this.restaurarRepuesto(producto, cantidad);
  }

  /** Reconstruye un repuesto ya persistido sin revalidar el estado actual. */
  restaurarRepuesto(producto: Producto, cantidad: number): void {
    if (!producto) throw new Error("El repuesto es obligatorio.");
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new RangeError("La cantidad del repuesto debe ser un entero positivo.");
    }
    this.repuestosUtilizados.push({ producto, cantidad });
  }

  calcularCostoTotal(): number {
    const costoRepuestos = this.repuestosUtilizados.reduce(
      (total, repuesto) =>
        total + repuesto.producto.precioActual.enUnidades() * repuesto.cantidad,
      0,
    );

    return this.costoManoObraActual + costoRepuestos;
  }
}
