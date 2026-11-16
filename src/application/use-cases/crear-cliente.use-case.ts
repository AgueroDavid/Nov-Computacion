import { Cliente, type DatosCliente } from "../../core/entities/cliente";

export type CrearClienteDTO = DatosCliente;

export interface ClienteRepositoryPort {
  guardar(cliente: Cliente): Promise<Cliente>;
}

export class CrearClienteUseCase {
  constructor(private readonly clienteRepository: ClienteRepositoryPort) {}

  async ejecutar(dto: CrearClienteDTO): Promise<Cliente> {
    const cliente = new Cliente(null, dto);
    return this.clienteRepository.guardar(cliente);
  }
}
