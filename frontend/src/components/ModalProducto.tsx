import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  actualizarProducto,
  crearProducto,
  type ActualizarProductoPayload,
  type CrearProductoPayload,
  type ProductoDTO,
} from "../services/producto.service";

interface ModalProductoProps {
  modo: "crear" | "editar";
  producto?: ProductoDTO;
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
      ?? "No se pudo completar la operación.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function ModalProducto({
  modo,
  producto,
  onClose,
  onSaved,
}: ModalProductoProps) {
  const [codigo, setCodigo] = useState(producto?.codigoProducto ?? "");
  const [codigoBarras, setCodigoBarras] = useState(producto?.codigoBarras ?? "");
  const [nombre, setNombre] = useState(producto?.nombre ?? "");
  const [precio, setPrecio] = useState(
    producto ? String(producto.precioUnitario) : "",
  );
  const [stock, setStock] = useState(producto ? String(producto.stock) : "0");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!codigo.trim() || !nombre.trim()) {
      setError("El código y el nombre son obligatorios.");
      return;
    }
    if (precio === "" || Number.isNaN(Number(precio)) || Number(precio) < 0) {
      setError("El precio debe ser un número no negativo.");
      return;
    }

    setGuardando(true);
    try {
      if (modo === "crear") {
        if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
          throw new Error("El stock inicial debe ser un entero no negativo.");
        }
        const payload: CrearProductoPayload = {
          codigo: codigo.trim(),
          nombre: nombre.trim(),
          precioUnitario: Number(precio),
          stock: Number(stock),
          ...(codigoBarras.trim() ? { codigoBarras: codigoBarras.trim() } : {}),
        };
        const creado = await crearProducto(payload);
        await onSaved(creado);
      } else {
        const payload: ActualizarProductoPayload = {
          codigo: codigo.trim(),
          nombre: nombre.trim(),
          precioUnitario: Number(precio),
          ...(codigoBarras.trim() ? { codigoBarras: codigoBarras.trim() } : {}),
        };
        const actualizado = await actualizarProducto(producto!.codigoProducto, payload);
        await onSaved(actualizado);
      }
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
        aria-labelledby="modal-producto-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">
              {modo === "crear" ? "Inventario" : producto?.codigoProducto}
            </p>
            <h2 id="modal-producto-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              {modo === "crear" ? "Nuevo producto" : "Editar producto"}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="producto-codigo">
                Código
              </label>
              <input
                id="producto-codigo"
                className={clasesInput}
                type="text"
                required
                value={codigo}
                onChange={(event) => setCodigo(event.currentTarget.value)}
                placeholder="Ej. P002"
                disabled={guardando}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="producto-barras">
                Código de barras
              </label>
              <input
                id="producto-barras"
                className={clasesInput}
                type="text"
                value={codigoBarras}
                onChange={(event) => setCodigoBarras(event.currentTarget.value)}
                placeholder="Opcional"
                disabled={guardando}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="producto-nombre">
              Nombre
            </label>
            <input
              id="producto-nombre"
              className={clasesInput}
              type="text"
              required
              value={nombre}
              onChange={(event) => setNombre(event.currentTarget.value)}
              placeholder="Ej. SSD 1 TB"
              disabled={guardando}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="producto-precio">
                Precio
              </label>
              <input
                id="producto-precio"
                className={clasesInput}
                type="number"
                min={0}
                step="0.01"
                required
                value={precio}
                onChange={(event) => setPrecio(event.currentTarget.value)}
                disabled={guardando}
              />
            </div>
            {modo === "crear" && (
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="producto-stock">
                  Stock inicial
                </label>
                <input
                  id="producto-stock"
                  className={clasesInput}
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={stock}
                  onChange={(event) => setStock(event.currentTarget.value)}
                  disabled={guardando}
                />
              </div>
            )}
          </div>

          {modo === "editar" && (
            <p className="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
              El stock se modifica con la acción “Actualizar Stock” para conservar el
              historial de ingresos de mercadería.
            </p>
          )}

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
              className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? "Guardando…"
                : modo === "crear" ? "Crear producto" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
