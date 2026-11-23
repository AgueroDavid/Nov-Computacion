import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenRepositoryParaCambios {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(orden: OrdenTrabajo): Promise<number>;
}

export class CambiarEstadoOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaCambios,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(
    idOrden: number,
    nuevoEstado: EstadoOrden,
    idEmpleado: number,
  ): Promise<OrdenTrabajo> {
    if (nuevoEstado === EstadoOrden.ENTREGADO) {
      throw new Error(
        "La entrega debe registrarse con el caso de uso de entrega y cobro.",
      );
    }
    if (nuevoEstado === EstadoOrden.FINALIZADO) {
      throw new Error(
        "La finalización debe registrarse con el caso de uso de finalización indicando el costo de mano de obra.",
      );
    }

    const empleado = await this.empleadoRepository.obtenerPorId(idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${idEmpleado}.`);
    if (!empleado.esTecnico()) {
      throw new Error("Solo un empleado con rol técnico puede cambiar el estado de una reparación.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);

    orden.cambiarEstado(nuevoEstado);
    await this.ordenTrabajoRepository.guardar(orden);
    return orden;
  }
}
