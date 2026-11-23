import type { Request, Response } from "express";
import {
  CrearClienteUseCase,
  type CrearClienteDTO,
} from "../../application/use-cases/crear-cliente.use-case";
import { BuscarClientesUseCase } from "../../application/use-cases/buscar-clientes.use-case";
import {
  ActualizarClienteUseCase,
  type ActualizarClienteDTO,
} from "../../application/use-cases/actualizar-cliente.use-case";

export class ClienteController {
  constructor(
    private readonly crearClienteUseCase: CrearClienteUseCase,
    private readonly buscarClientesUseCase: BuscarClientesUseCase,
    private readonly actualizarClienteUseCase?: ActualizarClienteUseCase,
  ) {}

  async buscar(req: Request, res: Response): Promise<void> {
    try {
      const nombre = req.query.q;
      if (typeof nombre !== "string" || nombre.trim().length < 2) {
        res.status(200).json([]);
        return;
      }

      const clientes = await this.buscarClientesUseCase.ejecutar(nombre);
      res.status(200).json(clientes.map((cliente) => ({
        idCliente: cliente.id,
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        dni: cliente.dni,
        direccion: cliente.direccion,
        telefono: cliente.telefono,
        codigoPostal: cliente.codigoPostal,
        correo: cliente.correo,
      })));
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al buscar clientes.";
      res.status(500).json({ error: mensaje });
    }
  }

  async crear(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as CrearClienteDTO;
      const cliente = await this.crearClienteUseCase.ejecutar(dto);

      res.status(201).json({
        idCliente: cliente.id,
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        dni: cliente.dni,
        direccion: cliente.direccion,
        telefono: cliente.telefono,
        codigoPostal: cliente.codigoPostal,
        correo: cliente.correo,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar el cliente.";
      res.status(400).json({ error: mensaje });
    }
  }

  async actualizar(req: Request, res: Response): Promise<void> {
    try {
      if (!this.actualizarClienteUseCase) {
        res.status(501).json({ error: "Actualización de clientes no habilitada." });
        return;
      }
      const idCliente = Number(req.params.id);
      if (!Number.isInteger(idCliente) || idCliente <= 0) {
        throw new Error("El id del cliente debe ser un entero positivo.");
      }

      const dto = req.body as ActualizarClienteDTO;
      const cliente = await this.actualizarClienteUseCase.ejecutar(idCliente, dto);
      res.status(200).json({
        idCliente: cliente.id,
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        dni: cliente.dni,
        direccion: cliente.direccion,
        telefono: cliente.telefono,
        codigoPostal: cliente.codigoPostal,
        correo: cliente.correo,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al actualizar el cliente.";
      res.status(400).json({ error: mensaje });
    }
  }
}
