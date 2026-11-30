import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";
import { MetodoPago } from "../../core/entities/venta";

export interface EntregarOrdenDTO {
  idVendedor: number;
  metodoPago: MetodoPago;
}

export interface OrdenRepositoryParaEntregar {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardarEntrega(orden: OrdenTrabajo, metodoPago: MetodoPago): Promise<void>;
}

export class EntregarOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaEntregar,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(idOrden: number, dto: EntregarOrdenDTO): Promise<OrdenTrabajo> {
    if (!Number.isInteger(idOrden) || idOrden <= 0) {
      throw new RangeError("El número de orden debe ser un entero positivo.");
    }
    if (!Object.values(MetodoPago).includes(dto.metodoPago)) {
      throw new Error("El método de pago informado no es válido.");
    }

    const vendedor = await this.empleadoRepository.obtenerPorId(dto.idVendedor);
    if (!vendedor) throw new Error(`No existe el empleado ${dto.idVendedor}.`);
    if (!vendedor.esVendedor()) {
      throw new Error("Solo un empleado con rol vendedor puede registrar la entrega y el cobro.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);
    if (orden.estado !== EstadoOrden.FINALIZADO) {
      throw new Error("Solo se puede entregar una orden en estado FINALIZADO.");
    }
    if (orden.fechaEntrega !== null || orden.metodoPagoEntrega !== null) {
      throw new Error("La orden ya fue entregada y cobrada.");
    }

    orden.entregar(vendedor, dto.metodoPago);
    await this.ordenTrabajoRepository.guardarEntrega(orden, dto.metodoPago);
    return orden;
  }
}
