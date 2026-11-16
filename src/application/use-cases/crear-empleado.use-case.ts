import { Empleado, RolEmpleado } from "../../core/entities/empleado";

export interface CrearEmpleadoDTO {
  nombre: string;
  apellido: string;
  rol: RolEmpleado;
}

export interface EmpleadoRepositoryCreacion {
  crear(datos: {
    nombre: string;
    apellido: string;
    rol: RolEmpleado;
  }): Promise<Empleado>;
}

export class CrearEmpleadoUseCase {
  constructor(private readonly empleadoRepository: EmpleadoRepositoryCreacion) {}

  async ejecutar(dto: CrearEmpleadoDTO): Promise<Empleado> {
    if (typeof dto.nombre !== "string" || !dto.nombre.trim()) {
      throw new Error("El nombre del empleado es obligatorio.");
    }
    if (typeof dto.apellido !== "string" || !dto.apellido.trim()) {
      throw new Error("El apellido del empleado es obligatorio.");
    }
    if (!Object.values(RolEmpleado).includes(dto.rol)) {
      throw new Error("El rol del empleado debe ser VENDEDOR o TECNICO.");
    }

    return this.empleadoRepository.crear({
      nombre: dto.nombre.trim(),
      apellido: dto.apellido.trim(),
      rol: dto.rol,
    });
  }
}
