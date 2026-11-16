import type { Producto } from "../../core/entities/producto";

export interface CatalogoProductoStock {
  obtenerPorCodigo(codigo: string): Promise<Producto | null>;
  ingresarStock(codigo: string, cantidad: number): Promise<Producto | null>;
}

export class IngresarStockProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoStock) {}

  async ejecutar(codigo: string, cantidad: number): Promise<Producto> {
    if (!codigo.trim()) {
      throw new Error("El código del producto es obligatorio.");
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error("La cantidad ingresada debe ser un entero positivo.");
    }

    const producto = await this.productoRepository.obtenerPorCodigo(codigo);
    if (!producto) throw new Error(`No existe el producto ${codigo}.`);

    producto.ingresarStock(cantidad);

    const actualizado = await this.productoRepository.ingresarStock(
      producto.codigo,
      cantidad,
    );
    if (!actualizado) throw new Error(`No existe el producto ${codigo}.`);
    return actualizado;
  }
}
