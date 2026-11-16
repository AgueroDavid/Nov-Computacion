import { Cliente } from "../../core/entities/cliente";

export interface ClienteBusquedaRepository {
  buscarPorNombre(nombre: string): Promise<Cliente[]>;
}

export class BuscarClientesUseCase {
  constructor(private readonly clienteRepository: ClienteBusquedaRepository) {}

  async ejecutar(nombre: string): Promise<Cliente[]> {
    const termino = nombre.trim();
    if (termino.length < 2) return [];
    return this.clienteRepository.buscarPorNombre(termino);
  }
}
