export enum RolEmpleado {
  VENDEDOR = "VENDEDOR",
  TECNICO = "TECNICO",
}

/** Empleado responsable de registrar ventas u órdenes y entregas de equipos. */
export class Empleado {
  readonly legajo: string;
  readonly activo: boolean;

  constructor(
    readonly id: number,
    readonly nombre: string,
    readonly apellido: string,
    readonly rol: RolEmpleado,
    legajo?: string,
    activo = true,
  ) {
    if (!Number.isInteger(id) || id <= 0) throw new RangeError("El id del empleado debe ser positivo.");
    if (!nombre.trim()) throw new Error("El nombre del empleado es obligatorio.");
    if (!apellido.trim()) throw new Error("El apellido del empleado es obligatorio.");
    if (!Object.values(RolEmpleado).includes(rol)) {
      throw new Error("El rol del empleado debe ser VENDEDOR o TECNICO.");
    }
    this.legajo = legajo?.trim() || `LEG-${String(id).padStart(4, "0")}`;
    this.activo = activo;
  }

  esVendedor(): boolean {
    return this.rol === RolEmpleado.VENDEDOR;
  }

  esTecnico(): boolean {
    return this.rol === RolEmpleado.TECNICO;
  }

  estaActivo(): boolean {
    return this.activo;
  }
}
