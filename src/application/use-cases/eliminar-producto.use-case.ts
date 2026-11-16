export interface CatalogoProductoBaja {
  eliminar(codigo: string): Promise<boolean>;
}

export class EliminarProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoBaja) {}

  async ejecutar(codigo: string): Promise<void> {
    if (!codigo.trim()) {
      throw new Error("El código del producto es obligatorio.");
    }

    const eliminado = await this.productoRepository.eliminar(codigo);
    if (!eliminado) throw new Error(`No existe el producto ${codigo}.`);
  }
}
