import type { Producto } from "../../core/entities/producto";

export interface CatalogoProductoRestauracion {
  restaurar(codigo: string): Promise<Producto | null>;
}

export class RestaurarProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoRestauracion) {}

  async ejecutar(codigo: string): Promise<Producto> {
    if (!codigo.trim()) {
      throw new Error("El código del producto es obligatorio.");
    }

    const producto = await this.productoRepository.restaurar(codigo);
    if (!producto) throw new Error(`No existe el producto ${codigo}.`);
    return producto;
  }
}
