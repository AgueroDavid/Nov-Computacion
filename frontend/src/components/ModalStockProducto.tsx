import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  ingresarStock,
  type ProductoDTO,
} from "../services/producto.service";

interface ModalStockProductoProps {
  producto: ProductoDTO;
  onClose: () => void;
  onSaved: (producto: ProductoDTO) => void | Promise<void>;
}

interface ApiErrorRespuesta {
  error?: string;
  message?: string;
}

function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorRespuesta>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo actualizar el stock.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function ModalStockProducto({
  producto,
  onClose,
  onSaved,
}: ModalStockProductoProps) {
  const [cantidad, setCantidad] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const unidades = Number(cantidad);
    if (!Number.isInteger(unidades) || unidades <= 0) {
      setError("La cantidad ingresada debe ser un entero positivo.");
      return;
    }

    setGuardando(true);
    try {
      const actualizado = await ingresarStock(producto.codigoProducto, unidades);
      await onSaved(actualizado);
      onClose();
    } catch (solicitudError) {
      setError(mensajeDeError(solicitudError));
    } finally {
      setGuardando(false);
    }
  }

  const clasesInput =
    "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        aria-labelledby="modal-stock-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-md rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">{producto.codigoProducto}</p>
            <h2 id="modal-stock-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Actualizar stock
            </h2>
          </div>
          <button
            aria-label="Cerrar ventana"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            type="button"
            onClick={onClose}
            disabled={guardando}
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </header>

        <form className="space-y-4 p-6" onSubmit={handleSubmit}>
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="font-medium text-slate-900">{producto.nombre}</p>
            <p className="mt-1 text-sm text-slate-600">
              Stock actual: <strong>{producto.stock}</strong> unidades
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="stock-ingreso">
              Unidades que ingresan
            </label>
            <input
              id="stock-ingreso"
              className={clasesInput}
              type="number"
              min={1}
              step={1}
              required
              autoFocus
              value={cantidad}
              onChange={(event) => setCantidad(event.currentTarget.value)}
              placeholder="Ej. 10"
              disabled={guardando}
            />
            <p className="mt-1 text-xs text-slate-500">
              La cantidad se suma al stock existente.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              type="button"
              onClick={onClose}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={guardando}
            >
              {guardando ? "Actualizando…" : "Sumar al stock"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
