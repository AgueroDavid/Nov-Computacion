import type { Request, Response } from "express";
import type { Empleado, RolEmpleado } from "../../core/entities/empleado";
import { ListarEmpleadosUseCase } from "../../application/use-cases/listar-empleados.use-case";
import {
  CrearEmpleadoUseCase,
  type CrearEmpleadoDTO,
} from "../../application/use-cases/crear-empleado.use-case";
import {
  ActualizarEmpleadoUseCase,
  type ActualizarEmpleadoDTO,
} from "../../application/use-cases/actualizar-empleado.use-case";
import { EliminarEmpleadoUseCase } from "../../application/use-cases/eliminar-empleado.use-case";

function empleadoDTO(empleado: Empleado) {
  return {
    idEmpleado: empleado.id,
    legajo: empleado.legajo,
    nombre: empleado.nombre,
    apellido: empleado.apellido,
    nombreCompleto: `${empleado.nombre} ${empleado.apellido}`,
    rol: empleado.rol,
    activo: empleado.activo,
  };
}

function mensajeDeError(error: unknown, porDefecto: string): string {
  return error instanceof Error ? error.message : porDefecto;
}

function parsearId(valor: string | string[] | undefined): number {
  const id = typeof valor === "string" ? Number(valor) : Number.NaN;
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("El id del empleado debe ser un entero positivo.");
  }
  return id;
}

export class EmpleadoController {
  constructor(
    private readonly listarEmpleadosUseCase: ListarEmpleadosUseCase,
    private readonly crearEmpleadoUseCase: CrearEmpleadoUseCase,
    private readonly actualizarEmpleadoUseCase: ActualizarEmpleadoUseCase,
    private readonly eliminarEmpleadoUseCase: EliminarEmpleadoUseCase,
  ) {}

  async listar(_req: Request, res: Response): Promise<void> {
    try {
      const empleados = await this.listarEmpleadosUseCase.ejecutar();
      res.status(200).json(empleados.map(empleadoDTO));
    } catch (error) {
      res.status(500).json({
        error: mensajeDeError(error, "No se pudieron listar los empleados."),
      });
    }
  }

  async crear(req: Request, res: Response): Promise<void> {
    try {
      const body = (req.body ?? {}) as Partial<CrearEmpleadoDTO>;
      const empleado = await this.crearEmpleadoUseCase.ejecutar({
        nombre: body.nombre as string,
        apellido: body.apellido as string,
        rol: body.rol as RolEmpleado,
      });
      res.status(201).json(empleadoDTO(empleado));
    } catch (error) {
      res.status(400).json({
        error: mensajeDeError(error, "Ocurrió un error al crear el empleado."),
      });
    }
  }

  async actualizar(req: Request, res: Response): Promise<void> {
    try {
      const id = parsearId(req.params.id);
      const body = (req.body ?? {}) as Partial<ActualizarEmpleadoDTO>;
      const dto: ActualizarEmpleadoDTO = {
        ...(body.nombre === undefined ? {} : { nombre: body.nombre }),
        ...(body.apellido === undefined ? {} : { apellido: body.apellido }),
        ...(body.rol === undefined ? {} : { rol: body.rol }),
      };
      const empleado = await this.actualizarEmpleadoUseCase.ejecutar(id, dto);
      res.status(200).json(empleadoDTO(empleado));
    } catch (error) {
      const mensaje = mensajeDeError(error, "Ocurrió un error al actualizar el empleado.");
      res.status(mensaje.startsWith("No existe") ? 404 : 400).json({ error: mensaje });
    }
  }

  async eliminar(req: Request, res: Response): Promise<void> {
    try {
      const id = parsearId(req.params.id);
      await this.eliminarEmpleadoUseCase.ejecutar(id);
      res.status(200).json({ mensaje: "Empleado dado de baja correctamente." });
    } catch (error) {
      const mensaje = mensajeDeError(error, "Ocurrió un error al eliminar el empleado.");
      res.status(mensaje.startsWith("No existe") ? 404 : 400).json({ error: mensaje });
    }
  }
}
