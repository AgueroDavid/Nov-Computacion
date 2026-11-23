import { Cliente, type DatosCliente } from "../../core/entities/cliente";

export type ActualizarClienteDTO = DatosCliente;

export interface ClienteRepositoryParaActualizar {
  obtenerPorId(id: number): Promise<Cliente | null>;
  guardar(cliente: Cliente): Promise<Cliente>;
}

export class ActualizarClienteUseCase {
  constructor(private readonly clienteRepository: ClienteRepositoryParaActualizar) {}

  async ejecutar(idCliente: number, dto: ActualizarClienteDTO): Promise<Cliente> {
    if (!Number.isInteger(idCliente) || idCliente <= 0) {
      throw new RangeError("El id del cliente debe ser positivo.");
    }

    const cliente = await this.clienteRepository.obtenerPorId(idCliente);
    if (!cliente) {
      throw new Error(`No existe el cliente ${idCliente}.`);
    }

    cliente.actualizarDatos(dto);
    return this.clienteRepository.guardar(cliente);
  }
}
