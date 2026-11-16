import { Producto } from "../../core/entities/producto";

export interface CatalogoProductoRepository {
  obtenerPorCodigo(codigo: string): Promise<Producto | null>;
}

export class ObtenerProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoRepository) {}

  async ejecutar(codigo: string): Promise<Producto | null> {
    return this.productoRepository.obtenerPorCodigo(codigo);
  }
}
