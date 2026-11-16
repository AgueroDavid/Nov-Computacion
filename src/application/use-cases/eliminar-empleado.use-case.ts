export interface EmpleadoRepositoryBaja {
  eliminar(id: number): Promise<boolean>;
}

export class EliminarEmpleadoUseCase {
  constructor(private readonly empleadoRepository: EmpleadoRepositoryBaja) {}

  async ejecutar(id: number): Promise<void> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El id del empleado debe ser un entero positivo.");
    }

    const eliminado = await this.empleadoRepository.eliminar(id);
    if (!eliminado) throw new Error(`No existe el empleado activo ${id}.`);
  }
}
