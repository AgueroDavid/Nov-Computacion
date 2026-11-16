import type { Request, Response } from "express";
import {
  CrearClienteUseCase,
  type CrearClienteDTO,
} from "../../application/use-cases/crear-cliente.use-case";
import { BuscarClientesUseCase } from "../../application/use-cases/buscar-clientes.use-case";

export class ClienteController {
  constructor(
    private readonly crearClienteUseCase: CrearClienteUseCase,
    private readonly buscarClientesUseCase: BuscarClientesUseCase,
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
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar el cliente.";
      res.status(400).json({ error: mensaje });
    }
  }
}
