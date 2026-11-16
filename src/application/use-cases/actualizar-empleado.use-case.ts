import { Empleado, RolEmpleado } from "../../core/entities/empleado";

export interface ActualizarEmpleadoDTO {
  nombre?: string;
  apellido?: string;
  rol?: RolEmpleado;
}

export interface EmpleadoRepositoryActualizacion {
  obtenerPorId(id: number): Promise<Empleado | null>;
  actualizar(
    id: number,
    datos: { nombre: string; apellido: string; rol: RolEmpleado },
  ): Promise<Empleado | null>;
}

export class ActualizarEmpleadoUseCase {
  constructor(private readonly empleadoRepository: EmpleadoRepositoryActualizacion) {}

  async ejecutar(id: number, dto: ActualizarEmpleadoDTO): Promise<Empleado> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El id del empleado debe ser un entero positivo.");
    }
    if (dto.nombre === undefined && dto.apellido === undefined && dto.rol === undefined) {
      throw new Error("Debes informar al menos un dato para actualizar.");
    }
    if (dto.nombre !== undefined && (typeof dto.nombre !== "string" || !dto.nombre.trim())) {
      throw new Error("El nombre del empleado no puede estar vacío.");
    }
    if (
      dto.apellido !== undefined &&
      (typeof dto.apellido !== "string" || !dto.apellido.trim())
    ) {
      throw new Error("El apellido del empleado no puede estar vacío.");
    }
    if (dto.rol !== undefined && !Object.values(RolEmpleado).includes(dto.rol)) {
      throw new Error("El rol del empleado debe ser VENDEDOR o TECNICO.");
    }

    const actual = await this.empleadoRepository.obtenerPorId(id);
    if (!actual) throw new Error(`No existe el empleado activo ${id}.`);

    const actualizado = await this.empleadoRepository.actualizar(id, {
      nombre: dto.nombre?.trim() || actual.nombre,
      apellido: dto.apellido?.trim() || actual.apellido,
      rol: dto.rol ?? actual.rol,
    });
    if (!actualizado) throw new Error(`No existe el empleado activo ${id}.`);
    return actualizado;
  }
}
