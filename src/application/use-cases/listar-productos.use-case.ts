import type { Producto } from "../../core/entities/producto";

export interface CatalogoProductoListado {
  listar(termino?: string): Promise<Producto[]>;
}

export class ListarProductosUseCase {
  constructor(private readonly productoRepository: CatalogoProductoListado) {}

  async ejecutar(termino?: string): Promise<Producto[]> {
    return this.productoRepository.listar(termino);
  }
}
