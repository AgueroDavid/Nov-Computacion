import { Empleado } from "../../core/entities/empleado";
import { Producto } from "../../core/entities/producto";
import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import {
  MetodoPago,
  Venta,
  type PoliticaComercial,
} from "../../core/entities/venta";

export interface RegistrarVentaDetalleDTO {
  /** Acepta el código interno o el código de barras del producto. */
  codigoProducto: string;
  cantidad: number;
  /** Se ignora si se envía; el precio se obtiene del catálogo del servidor. */
  precioUnitario?: number;
}

export interface RegistrarVentaDTO {
  idEmpleado: number;
  metodoPago: MetodoPago;
  detalles: RegistrarVentaDetalleDTO[];
  /** Obligatorio para pagos con tarjeta según la regla de firma del comprobante. */
  comprobanteTarjetaFirmado?: boolean;
  compradorEsEmpleado?: boolean;
}

export interface VentaRegistradaResultado {
  nroTicket: number;
  subtotal: number;
  descuento: number;
  interes: number;
  total: number;
}

/** Puerto de salida para mantener la capa de aplicación desacoplada de PostgreSQL. */
export interface VentaRepositoryPort {
  guardarVenta(venta: Venta): Promise<number>;
}

export const POLITICA_COMERCIAL_POR_DEFECTO: PoliticaComercial = {
  descuentoEfectivoPorcentaje: 10,
  descuentoEmpleadoPorcentaje: 20,
  interesTarjetaPorcentaje: 0,
};

export interface ProductoRepositoryPort {
  obtenerPorCodigo(codigo: string): Promise<Producto | null>;
}

export class RegistrarVentaUseCase {
  private politicaActual: PoliticaComercial;

  constructor(
    private readonly ventaRepository: VentaRepositoryPort,
    private readonly productoRepository: ProductoRepositoryPort,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
    politicaComercial: PoliticaComercial = POLITICA_COMERCIAL_POR_DEFECTO,
  ) {
    this.politicaActual = this.validarPolitica(politicaComercial);
  }

  obtenerPoliticaComercial(): PoliticaComercial {
    return { ...this.politicaActual };
  }

  actualizarPoliticaComercial(politica: PoliticaComercial): PoliticaComercial {
    this.politicaActual = this.validarPolitica(politica);
    return { ...this.politicaActual };
  }

  private validarPolitica(politica: PoliticaComercial): PoliticaComercial {
    const {
      descuentoEfectivoPorcentaje,
      descuentoEmpleadoPorcentaje,
      interesTarjetaPorcentaje,
    } = politica;

    if (
      !Number.isFinite(descuentoEfectivoPorcentaje) ||
      descuentoEfectivoPorcentaje < 0 ||
      descuentoEfectivoPorcentaje > 100
    ) {
      throw new RangeError("El descuento por efectivo debe estar entre 0 y 100.");
    }
    if (
      !Number.isFinite(descuentoEmpleadoPorcentaje) ||
      descuentoEmpleadoPorcentaje < 0 ||
      descuentoEmpleadoPorcentaje > 100
    ) {
      throw new RangeError("El descuento para empleados debe estar entre 0 y 100.");
    }
    if (!Number.isFinite(interesTarjetaPorcentaje) || interesTarjetaPorcentaje < 0) {
      throw new RangeError("El interés de tarjeta debe ser un número no negativo.");
    }

    return {
      descuentoEfectivoPorcentaje,
      descuentoEmpleadoPorcentaje,
      interesTarjetaPorcentaje,
    };
  }

  async ejecutar(dto: RegistrarVentaDTO): Promise<VentaRegistradaResultado> {
    const empleado = await this.empleadoRepository.obtenerPorId(dto.idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${dto.idEmpleado}.`);
    if (!empleado.esVendedor()) {
      throw new Error("Solo un empleado con rol vendedor puede registrar ventas.");
    }

    // El nro_ticket persistido lo genera PostgreSQL. La entidad requiere un
    // identificador durante su construcción; el repositorio usa el identity DB.
    const venta = new Venta(Date.now(), new Date(), empleado);

    for (const detalleDTO of dto.detalles) {
      const producto = await this.productoRepository.obtenerPorCodigo(detalleDTO.codigoProducto);
      if (!producto) {
        throw new Error(`No existe el producto ${detalleDTO.codigoProducto}.`);
      }
      producto.validarSalida(detalleDTO.cantidad);
      venta.agregarProducto(producto, detalleDTO.cantidad);
    }

    venta.confirmarPago(
      dto.metodoPago,
      this.politicaActual,
      dto.compradorEsEmpleado ?? false,
      dto.comprobanteTarjetaFirmado ?? false,
    );

    const nroTicket = await this.ventaRepository.guardarVenta(venta);
    return {
      nroTicket,
      subtotal: venta.subtotal.enUnidades(),
      descuento: venta.descuento.enUnidades(),
      interes: venta.interes.enUnidades(),
      total: venta.total.enUnidades(),
    };
  }
}
