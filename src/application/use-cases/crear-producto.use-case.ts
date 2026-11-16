import { Producto } from "../../core/entities/producto";
import { Dinero } from "../../core/shared/dinero";

export interface CrearProductoDTO {
  codigo: string;
  nombre: string;
  precioUnitario: number;
  stock?: number;
  codigoBarras?: string;
}

export interface ResultadoCreacionProducto {
  producto: Producto;
  reactivado: boolean;
}

export interface CatalogoProductoCreacion {
  crear(producto: Producto): Promise<ResultadoCreacionProducto>;
}

export class CrearProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoCreacion) {}

  async ejecutar(dto: CrearProductoDTO): Promise<ResultadoCreacionProducto> {
    if (typeof dto.codigo !== "string" || !dto.codigo.trim()) {
      throw new Error("El código del producto es obligatorio.");
    }
    if (typeof dto.nombre !== "string" || !dto.nombre.trim()) {
      throw new Error("El nombre del producto es obligatorio.");
    }
    if (typeof dto.precioUnitario !== "number" ||
        !Number.isFinite(dto.precioUnitario) ||
        dto.precioUnitario < 0) {
      throw new Error("El precio debe ser un número no negativo.");
    }

    const stock = dto.stock ?? 0;
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("El stock inicial debe ser un entero no negativo.");
    }

    const codigo = dto.codigo.trim();
    const codigoBarras = dto.codigoBarras?.trim() || codigo;
    const producto = new Producto(
      codigo,
      dto.nombre.trim(),
      Dinero.desdeUnidades(dto.precioUnitario),
      stock,
      codigoBarras,
    );

    return this.productoRepository.crear(producto);
  }
}
