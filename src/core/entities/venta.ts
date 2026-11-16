import { Cliente } from "./cliente";
import { DetalleVenta } from "./detalle-venta";
import { Empleado } from "./empleado";
import { Producto } from "./producto";
import { Dinero } from "../shared/dinero";

export enum MetodoPago {
  EFECTIVO = "EFECTIVO",
  TRANSFERENCIA = "TRANSFERENCIA",
  TARJETA_CREDITO = "TARJETA_CREDITO",
}

export enum EstadoVenta {
  ABIERTA = "ABIERTA",
  PAGADA = "PAGADA",
  CANCELADA = "CANCELADA",
}

/** Parámetros variables del negocio: el porcentaje de interés y descuentos no se fija en la entidad. */
export interface PoliticaComercial {
  descuentoEfectivoPorcentaje: number;
  descuentoEmpleadoPorcentaje: number;
  interesTarjetaPorcentaje: number;
}

const POLITICA_COMERCIAL_POR_DEFECTO: PoliticaComercial = {
  descuentoEfectivoPorcentaje: 10,
  descuentoEmpleadoPorcentaje: 20,
  interesTarjetaPorcentaje: 0,
};

/** Venta como agregado: contiene sus detalles y protege el cálculo de sus importes. */
export class Venta {
  private lineas: DetalleVenta[] = [];
  private estadoActual = EstadoVenta.ABIERTA;
  private medioPago?: MetodoPago;
  private descuentoAplicado = Dinero.cero();
  private interesAplicado = Dinero.cero();
  private importeFinal = Dinero.cero();
  private stockAplicado = false;

  constructor(
    readonly nroTicket: number,
    readonly fechaHora: Date,
    readonly empleado: Empleado,
    readonly cliente: Cliente | null = null,
  ) {
    if (!Number.isInteger(nroTicket) || nroTicket <= 0) throw new RangeError("El número de ticket debe ser positivo.");
    if (Number.isNaN(fechaHora.getTime())) throw new RangeError("La fecha de venta no es válida.");
    if (!empleado.esVendedor()) throw new Error("Solo un vendedor puede registrar una venta.");
  }

  get detalles(): readonly DetalleVenta[] { return [...this.lineas]; }
  get estado(): EstadoVenta { return this.estadoActual; }
  get metodoPago(): MetodoPago | undefined { return this.medioPago; }
  get descuento(): Dinero { return this.descuentoAplicado; }
  get interes(): Dinero { return this.interesAplicado; }
  get total(): Dinero { return this.importeFinal; }

  get subtotal(): Dinero {
    return this.lineas.reduce((total, linea) => total.sumar(linea.subtotal), Dinero.cero());
  }

  agregarDetalle(detalle: DetalleVenta): void {
    this.exigirAbierta();
    detalle.producto.validarSalida(detalle.cantidad);
    this.lineas.push(detalle);
  }

  agregarProducto(producto: Producto, cantidad = 1): void {
    this.agregarDetalle(new DetalleVenta(null, producto, cantidad, producto.precioActual));
  }

  setMetodoPago(metodo: MetodoPago): void {
    this.exigirAbierta();
    if (!Object.values(MetodoPago).includes(metodo)) {
      throw new Error(`Método de pago no soportado: ${metodo}.`);
    }
    this.medioPago = metodo;
  }

  /** Calcula subtotal, descuento, interés y total usando los detalles de la venta. */
  calcularTotal(
    politica: PoliticaComercial = POLITICA_COMERCIAL_POR_DEFECTO,
    compradorEsEmpleado = false,
  ): Dinero {
    this.exigirAbierta();
    this.validarPolitica(politica);

    const subtotal = this.lineas.reduce(
      (acumulado, detalle) => acumulado.sumar(detalle.subtotal),
      Dinero.cero(),
    );
    const porcentajeDescuento = compradorEsEmpleado
      ? politica.descuentoEmpleadoPorcentaje
      : this.medioPago === MetodoPago.EFECTIVO
        ? politica.descuentoEfectivoPorcentaje
        : 0;

    this.descuentoAplicado = subtotal.aplicarPorcentaje(porcentajeDescuento);
    this.interesAplicado = this.medioPago === MetodoPago.TARJETA_CREDITO
      ? subtotal.restar(this.descuentoAplicado).aplicarPorcentaje(politica.interesTarjetaPorcentaje)
      : Dinero.cero();
    this.importeFinal = subtotal.restar(this.descuentoAplicado).sumar(this.interesAplicado);

    return this.importeFinal;
  }

  eliminarProducto(codigoProducto: string): void {
    this.exigirAbierta();
    const indice = this.lineas.findIndex((linea) => linea.codigoProducto === codigoProducto);
    if (indice === -1) throw new Error(`El producto ${codigoProducto} no está en la venta.`);
    this.lineas.splice(indice, 1);
  }

  confirmarPago(
    metodo: MetodoPago,
    politica: PoliticaComercial,
    compradorEsEmpleado = false,
    comprobanteTarjetaFirmado = false,
  ): void {
    this.exigirAbierta();
    if (this.lineas.length === 0) throw new Error("No se puede cobrar una venta sin productos.");
    this.validarPolitica(politica);
    if (metodo === MetodoPago.TARJETA_CREDITO && !comprobanteTarjetaFirmado) {
      throw new Error("La operación con tarjeta requiere la firma del cliente en el comprobante.");
    }

    this.setMetodoPago(metodo);
    this.calcularTotal(politica, compradorEsEmpleado);
    this.estadoActual = EstadoVenta.PAGADA;
  }

  /**
   * Aplica las bajas luego de aprobar el pago. El repositorio debe persistir la venta
   * y estas existencias dentro de una única transacción.
   */
  aplicarSalidaStock(productos: ReadonlyMap<string, Producto>): void {
    if (this.estadoActual !== EstadoVenta.PAGADA) throw new Error("La venta debe estar pagada para descontar stock.");
    if (this.stockAplicado) throw new Error("El stock de esta venta ya fue actualizado.");

    const cantidades = new Map<string, number>();
    for (const linea of this.lineas) {
      cantidades.set(linea.codigoProducto, (cantidades.get(linea.codigoProducto) ?? 0) + linea.cantidad);
    }
    for (const [codigo, cantidad] of cantidades) {
      const producto = productos.get(codigo);
      if (!producto) throw new Error(`No se encontró el producto ${codigo} para actualizar stock.`);
      producto.validarSalida(cantidad);
    }
    for (const [codigo, cantidad] of cantidades) productos.get(codigo)!.descontar(cantidad);
    this.stockAplicado = true;
  }

  cancelar(): void {
    this.exigirAbierta();
    this.estadoActual = EstadoVenta.CANCELADA;
  }

  private exigirAbierta(): void {
    if (this.estadoActual !== EstadoVenta.ABIERTA) throw new Error("La venta ya no está abierta.");
  }

  private validarPolitica(politica: PoliticaComercial): void {
    for (const porcentaje of [
      politica.descuentoEfectivoPorcentaje,
      politica.descuentoEmpleadoPorcentaje,
      politica.interesTarjetaPorcentaje,
    ]) {
      if (!Number.isFinite(porcentaje) || porcentaje < 0) {
        throw new RangeError("Los porcentajes de la política comercial deben ser no negativos.");
      }
    }
  }
}
