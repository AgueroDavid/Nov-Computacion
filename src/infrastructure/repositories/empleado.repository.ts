import type { Pool } from "pg";
import { Empleado, RolEmpleado } from "../../core/entities/empleado";
import type { EmpleadoRepositoryPort } from "../../application/ports/empleado.repository.port";

interface EmpleadoRow {
  id_empleado: number;
  legajo: string;
  nombre: string;
  apellido: string;
  rol: string;
  activo: boolean;
}

export interface DatosCreacionEmpleado {
  nombre: string;
  apellido: string;
  rol: RolEmpleado;
}

export interface DatosActualizacionEmpleado {
  nombre: string;
  apellido: string;
  rol: RolEmpleado;
}

const SELECT_EMPLEADO = `SELECT id_empleado, legajo, nombre, apellido, rol, activo
FROM empleado`;

function mapearEmpleado(row: EmpleadoRow): Empleado {
  if (!Object.values(RolEmpleado).includes(row.rol as RolEmpleado)) {
    throw new Error(`Rol de empleado inválido para el empleado ${row.id_empleado}.`);
  }
  return new Empleado(
    row.id_empleado,
    row.nombre,
    row.apellido,
    row.rol as RolEmpleado,
    row.legajo,
    row.activo,
  );
}

function mensajeDeBaseDeDatos(error: unknown): Error {
  if (typeof error === "object" && error !== null && "code" in error) {
    const codigo = (error as { code?: string }).code;
    if (codigo === "23514") {
      return new Error("El rol del empleado debe ser VENDEDOR o TECNICO.");
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}

export class EmpleadoRepository implements EmpleadoRepositoryPort {
  constructor(private readonly pool: Pool) {}

  async obtenerPorId(id: number): Promise<Empleado | null> {
    const result = await this.pool.query<EmpleadoRow>(
      `${SELECT_EMPLEADO}
       WHERE id_empleado = $1
         AND activo = TRUE`,
      [id],
    );
    const row = result.rows[0];
    return row ? mapearEmpleado(row) : null;
  }

  async listarTodos(): Promise<Empleado[]> {
    const result = await this.pool.query<EmpleadoRow>(
      `${SELECT_EMPLEADO}
       WHERE activo = TRUE
       ORDER BY apellido, nombre, id_empleado`,
    );
    return result.rows.map(mapearEmpleado);
  }

  async crear(datos: DatosCreacionEmpleado): Promise<Empleado> {
    try {
      const result = await this.pool.query<EmpleadoRow>(
        `INSERT INTO empleado (nombre, apellido, rol)
         VALUES ($1, $2, $3)
         RETURNING id_empleado, legajo, nombre, apellido, rol, activo`,
        [datos.nombre, datos.apellido, datos.rol],
      );
      const row = result.rows[0];
      if (!row) throw new Error("PostgreSQL no devolvió el empleado creado.");
      return mapearEmpleado(row);
    } catch (error) {
      throw mensajeDeBaseDeDatos(error);
    }
  }

  async actualizar(
    id: number,
    datos: DatosActualizacionEmpleado,
  ): Promise<Empleado | null> {
    try {
      const result = await this.pool.query<EmpleadoRow>(
        `UPDATE empleado
         SET nombre = $2,
             apellido = $3,
             rol = $4
         WHERE id_empleado = $1
           AND activo = TRUE
         RETURNING id_empleado, legajo, nombre, apellido, rol, activo`,
        [id, datos.nombre, datos.apellido, datos.rol],
      );
      const row = result.rows[0];
      return row ? mapearEmpleado(row) : null;
    } catch (error) {
      throw mensajeDeBaseDeDatos(error);
    }
  }

  async eliminar(id: number): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE empleado
       SET activo = FALSE
       WHERE id_empleado = $1
         AND activo = TRUE`,
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
