import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenRepositoryParaAsignarTecnico {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(orden: OrdenTrabajo): Promise<number>;
}

export class AsignarTecnicoOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaAsignarTecnico,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(idOrden: number, idTecnico: number): Promise<OrdenTrabajo> {
    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);

    const tecnico = await this.empleadoRepository.obtenerPorId(idTecnico);
    if (!tecnico) throw new Error(`No existe el empleado ${idTecnico}.`);

    orden.asignarTecnico(tecnico);
    await this.ordenTrabajoRepository.guardar(orden);
    return orden;
  }
}
