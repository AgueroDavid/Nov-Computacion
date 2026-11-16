import { OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenTrabajoListadoRepository {
  obtenerTodas(): Promise<OrdenTrabajo[]>;
}

export class ListarOrdenesUseCase {
  constructor(private readonly ordenTrabajoRepository: OrdenTrabajoListadoRepository) {}

  async ejecutar(): Promise<OrdenTrabajo[]> {
    return this.ordenTrabajoRepository.obtenerTodas();
  }
}
