import { Dinero } from "../shared/dinero";
import { Producto } from "./producto";

/** Línea de venta; conserva el precio unitario al momento de la operación. */
export class DetalleVenta {
  readonly subtotal: Dinero;

  constructor(
    readonly id: number | null,
    readonly producto: Producto,
    readonly cantidad: number,
    readonly precioUnitario: Dinero,
  ) {
    if (id !== null && (!Number.isInteger(id) || id <= 0)) throw new RangeError("Id de detalle inválido.");
    if (!Number.isInteger(cantidad) || cantidad <= 0) throw new RangeError("La cantidad debe ser positiva.");
    if (precioUnitario.esNegativo()) throw new RangeError("El precio unitario no puede ser negativo.");
    this.subtotal = precioUnitario.multiplicarPor(cantidad);
  }

  get codigoProducto(): string { return this.producto.codigo; }
}
