import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenRepositoryParaFinalizar {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(orden: OrdenTrabajo): Promise<number>;
}

export class FinalizarOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaFinalizar,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(
    idOrden: number,
    costoManoObra: number,
    idEmpleado: number,
  ): Promise<OrdenTrabajo> {
    const empleado = await this.empleadoRepository.obtenerPorId(idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${idEmpleado}.`);
    if (!empleado.esTecnico()) {
      throw new Error("Solo un empleado con rol técnico puede finalizar una reparación.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);

    orden.asignarCostoManoObra(costoManoObra);
    orden.cambiarEstado(EstadoOrden.FINALIZADO);
    await this.ordenTrabajoRepository.guardar(orden);
    return orden;
  }
}
