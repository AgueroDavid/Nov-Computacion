import { HistorialEstado } from "../../core/entities/historial-estado";

export interface HistorialOrdenRepositoryPort {
  obtenerHistorial(idOrden: number): Promise<HistorialEstado[]>;
}

export class ListarHistorialOrdenUseCase {
  constructor(private readonly ordenTrabajoRepository: HistorialOrdenRepositoryPort) {}

  async ejecutar(idOrden: number): Promise<HistorialEstado[]> {
    return this.ordenTrabajoRepository.obtenerHistorial(idOrden);
  }
}
