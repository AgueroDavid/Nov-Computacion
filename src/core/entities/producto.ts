import { Dinero } from "../shared/dinero";

/** Producto vendible con código único, precio vigente, existencia y estado activo. */
export class Producto {
  private _activo: boolean;

  constructor(
    readonly codigo: string,
    readonly nombre: string,
    private precio: Dinero,
    private existencia: number,
    readonly codigoBarras: string = codigo,
    activo = true,
  ) {
    if (!codigo.trim()) throw new Error("El código del producto es obligatorio.");
    if (!nombre.trim()) throw new Error("El nombre del producto es obligatorio.");
    if (!codigoBarras.trim()) throw new Error("El código de barras del producto es obligatorio.");
    if (precio.esNegativo()) throw new RangeError("El precio no puede ser negativo.");
    if (!Number.isInteger(existencia)) throw new RangeError("El stock debe ser un número entero.");
    this._activo = activo;
  }

  get precioActual(): Dinero { return this.precio; }
  get stock(): number { return this.existencia; }
  get activo(): boolean { return this._activo; }
  get estaActivo(): boolean { return this._activo; }

  darDeBaja(): void { this._activo = false; }
  restaurar(): void { this._activo = true; }

  cambiarPrecio(nuevoPrecio: Dinero): void {
    if (nuevoPrecio.esNegativo()) throw new RangeError("El precio no puede ser negativo.");
    this.precio = nuevoPrecio;
  }

  validarSalida(cantidad: number): void {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new RangeError("La cantidad a vender debe ser un entero positivo.");
    }
  }

  descontar(cantidad: number): void {
    this.validarSalida(cantidad);
    // Se permite inventario negativo para registrar una venta sin existencias suficientes.
    this.existencia -= cantidad;
  }

  ingresarStock(cantidad: number): void {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new RangeError("La cantidad ingresada debe ser un entero positivo.");
    }
    this.existencia += cantidad;
  }
}
