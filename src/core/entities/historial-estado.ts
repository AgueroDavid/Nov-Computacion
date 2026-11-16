import type { EstadoOrden } from "./orden-trabajo";

/** Cambio inmutable que conserva el estado de una orden y el instante en que ocurrió. */
export class HistorialEstado {
  constructor(
    readonly id: number | null,
    readonly nroOrden: number,
    readonly estado: EstadoOrden,
    readonly fechaCambio: Date,
  ) {
    if (id !== null && (!Number.isInteger(id) || id <= 0)) throw new RangeError("Id de historial inválido.");
    if (!Number.isInteger(nroOrden) || nroOrden <= 0) throw new RangeError("Número de orden inválido.");
    if (Number.isNaN(fechaCambio.getTime())) throw new RangeError("La fecha del historial no es válida.");
  }
}
