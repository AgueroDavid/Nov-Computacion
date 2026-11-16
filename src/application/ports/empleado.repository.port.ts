import { Empleado } from "../../core/entities/empleado";

export interface EmpleadoRepositoryPort {
  obtenerPorId(id: number): Promise<Empleado | null>;
  listarTodos(): Promise<Empleado[]>;
}
