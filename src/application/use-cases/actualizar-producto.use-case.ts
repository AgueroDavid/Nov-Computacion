import { Producto } from "../../core/entities/producto";
import { Dinero } from "../../core/shared/dinero";

export interface ActualizarProductoDTO {
  codigo?: string;
  codigoBarras?: string;
  nombre?: string;
  precioUnitario?: number;
}

export interface DatosActualizacionProducto {
  codigo: string;
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
}

export interface CatalogoProductoActualizacion {
  obtenerPorCodigo(codigo: string): Promise<Producto | null>;
  actualizar(
    codigoActual: string,
    datos: DatosActualizacionProducto,
  ): Promise<Producto | null>;
}

export class ActualizarProductoUseCase {
  constructor(private readonly productoRepository: CatalogoProductoActualizacion) {}

  async ejecutar(codigoActual: string, dto: ActualizarProductoDTO): Promise<Producto> {
    if (!codigoActual.trim()) {
      throw new Error("El código actual del producto es obligatorio.");
    }
    if (
      dto.codigo === undefined &&
      dto.codigoBarras === undefined &&
      dto.nombre === undefined &&
      dto.precioUnitario === undefined
    ) {
      throw new Error("Debes informar al menos un dato para actualizar.");
    }
    if (dto.codigo !== undefined && !dto.codigo.trim()) {
      throw new Error("El código del producto no puede estar vacío.");
    }
    if (dto.codigoBarras !== undefined && !dto.codigoBarras.trim()) {
      throw new Error("El código de barras del producto no puede estar vacío.");
    }
    if (dto.nombre !== undefined && !dto.nombre.trim()) {
      throw new Error("El nombre del producto no puede estar vacío.");
    }
    if (
      dto.precioUnitario !== undefined &&
      (typeof dto.precioUnitario !== "number" ||
        !Number.isFinite(dto.precioUnitario) ||
        dto.precioUnitario < 0)
    ) {
      throw new Error("El precio debe ser un número no negativo.");
    }

    const actual = await this.productoRepository.obtenerPorCodigo(codigoActual);
    if (!actual) throw new Error(`No existe el producto ${codigoActual}.`);

    const codigo = dto.codigo?.trim() || actual.codigo;
    const codigoBarras = dto.codigoBarras?.trim() || actual.codigoBarras;
    const nombre = dto.nombre?.trim() || actual.nombre;
    const precio = dto.precioUnitario === undefined
      ? actual.precioActual
      : Dinero.desdeUnidades(dto.precioUnitario);

    new Producto(codigo, nombre, precio, actual.stock, codigoBarras);

    const actualizado = await this.productoRepository.actualizar(actual.codigo, {
      codigo,
      codigoBarras,
      nombre,
      precioUnitario: precio.enUnidades(),
    });
    if (!actualizado) throw new Error(`No existe el producto ${codigoActual}.`);
    return actualizado;
  }
}
