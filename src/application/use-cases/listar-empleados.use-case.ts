import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";

export class ListarEmpleadosUseCase {
  constructor(private readonly empleadoRepository: EmpleadoRepositoryPort) {}

  async ejecutar() {
    return this.empleadoRepository.listarTodos();
  }
}
