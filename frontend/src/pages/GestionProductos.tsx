import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import ModalProducto from "../components/ModalProducto";
import ModalStockProducto from "../components/ModalStockProducto";
import {
  eliminarProducto,
  listarProductos,
  restaurarProducto,
  type ProductoDTO,
} from "../services/producto.service";

interface ApiErrorRespuesta {
  error?: string;
  message?: string;
}

interface Toast {
  tipo: "info" | "exito" | "error";
  texto: string;
}

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorRespuesta>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo completar la operación.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function GestionProductos() {
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [productoEditar, setProductoEditar] = useState<ProductoDTO | null>(null);
  const [productoStock, setProductoStock] = useState<ProductoDTO | null>(null);
  const [ultimoEliminadoId, setUltimoEliminadoId] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    let activo = true;

    listarProductos()
      .then((lista) => {
        if (activo) setProductos(lista);
      })
      .catch((solicitudError: unknown) => {
        if (activo) setError(mensajeDeError(solicitudError));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const recargar = useCallback(async (termino = busqueda) => {
    setCargando(true);
    setError("");
    try {
      setProductos(await listarProductos(termino));
    } catch (solicitudError) {
      setError(mensajeDeError(solicitudError));
    } finally {
      setCargando(false);
    }
  }, [busqueda]);

  const restaurarUltimo = useCallback(async (codigo: string) => {
    try {
      const producto = await restaurarProducto(codigo);
      setUltimoEliminadoId(null);
      setToast({
        tipo: "exito",
        texto: `Producto ${producto.codigoProducto} restaurado correctamente.`,
      });
      await recargar();
    } catch (solicitudError) {
      setToast({ tipo: "error", texto: mensajeDeError(solicitudError) });
    }
  }, [recargar]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey && event.key.toLowerCase() === "z" && ultimoEliminadoId) {
        event.preventDefault();
        void restaurarUltimo(ultimoEliminadoId);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ultimoEliminadoId, restaurarUltimo]);

  async function handleEliminar(producto: ProductoDTO) {
    setEliminandoId(producto.codigoProducto);
    setMensaje("");
    try {
      await eliminarProducto(producto.codigoProducto);
      await recargar();
      setUltimoEliminadoId(producto.codigoProducto);
      setToast({
        tipo: "info",
        texto: "Producto eliminado. Presiona Ctrl+Z para deshacer",
      });
    } catch (solicitudError) {
      setToast({ tipo: "error", texto: mensajeDeError(solicitudError) });
    } finally {
      setEliminandoId(null);
    }
  }

  function handleBuscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensaje("");
    void recargar(busqueda);
  }

  function limpiarBusqueda() {
    setBusqueda("");
    setMensaje("");
    void recargar("");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
              Nov@ Computación
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Gestión de Productos e Inventario
            </h1>
            <p className="mt-2 text-slate-600">
              Consulta el catálogo, registra artículos y actualiza precios o stock.
            </p>
          </div>
          <button
            className="shrink-0 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200"
            type="button"
            onClick={() => setModalCrearAbierto(true)}
          >
            Nuevo Producto
          </button>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <form className="flex w-full max-w-xl gap-2" onSubmit={handleBuscar}>
              <input
                className="block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                type="search"
                value={busqueda}
                onChange={(event) => setBusqueda(event.currentTarget.value)}
                placeholder="Buscar por código, código de barras o nombre…"
                aria-label="Buscar productos"
              />
              <button
                className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900"
                type="submit"
              >
                Buscar
              </button>
              {busqueda && (
                <button
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  type="button"
                  onClick={limpiarBusqueda}
                >
                  Limpiar
                </button>
              )}
            </form>
            <button
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              onClick={() => void recargar()}
              disabled={cargando}
            >
              {cargando ? "Actualizando…" : "Actualizar lista"}
            </button>
          </div>

          {error && (
            <p className="mx-6 mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          {mensaje && (
            <p className="mx-6 mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700" role="status">
              {mensaje}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4">Código de barras</th>
                  <th className="min-w-56 px-6 py-4">Producto</th>
                  <th className="whitespace-nowrap px-6 py-4">Precio</th>
                  <th className="whitespace-nowrap px-6 py-4">Stock</th>
                  <th className="px-6 py-4"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cargando && productos.length === 0 ? (
                  <tr>
                    <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={6}>
                      Cargando productos…
                    </td>
                  </tr>
                ) : productos.length === 0 ? (
                  <tr>
                    <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={6}>
                      No se encontraron productos para la búsqueda.
                    </td>
                  </tr>
                ) : (
                  productos.map((producto) => (
                    <tr className="align-middle" key={producto.codigoProducto}>
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                        {producto.codigoProducto}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                        {producto.codigoBarras}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800">
                        {producto.nombre}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-700">
                        {formatoMoneda.format(producto.precioUnitario)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          producto.stock <= 0
                            ? "bg-red-100 text-red-800"
                            : producto.stock <= 5
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {producto.stock} u.
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-900"
                          type="button"
                          onClick={() => setProductoEditar(producto)}
                        >
                          Editar Precio
                        </button>
                        <button
                          className="ml-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
                          type="button"
                          onClick={() => setProductoStock(producto)}
                        >
                          Actualizar Stock
                        </button>
                        <button
                          aria-label={`Eliminar ${producto.nombre}`}
                          className="ml-2 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          onClick={() => void handleEliminar(producto)}
                          disabled={eliminandoId === producto.codigoProducto}
                        >
                          {eliminandoId === producto.codigoProducto ? "Eliminando…" : "Eliminar"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {modalCrearAbierto && (
        <ModalProducto
          modo="crear"
          onClose={() => setModalCrearAbierto(false)}
          onSaved={async (producto) => {
            setMensaje(`Producto ${producto.codigoProducto} creado correctamente.`);
            await recargar();
          }}
        />
      )}

      {productoEditar !== null && (
        <ModalProducto
          modo="editar"
          producto={productoEditar}
          onClose={() => setProductoEditar(null)}
          onSaved={async (producto) => {
            setMensaje(`Producto ${producto.codigoProducto} actualizado correctamente.`);
            await recargar();
          }}
        />
      )}

      {productoStock !== null && (
        <ModalStockProducto
          producto={productoStock}
          onClose={() => setProductoStock(null)}
          onSaved={async (producto) => {
            setMensaje(
              `Stock de ${producto.codigoProducto} actualizado a ${producto.stock} unidades.`,
            );
            await recargar();
          }}
        />
      )}

      {toast !== null && (
        <div
          className={`fixed bottom-6 right-6 z-[60] flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-2xl ${
            toast.tipo === "error"
              ? "bg-red-700 text-white"
              : toast.tipo === "exito"
                ? "bg-emerald-700 text-white"
                : "bg-slate-900 text-white"
          }`}
          role={toast.tipo === "error" ? "alert" : "status"}
        >
          <p>{toast.texto}</p>
          {toast.tipo === "info" && ultimoEliminadoId !== null && (
            <button
              className="shrink-0 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold transition hover:bg-white/30"
              type="button"
              onClick={() => void restaurarUltimo(ultimoEliminadoId)}
            >
              Deshacer
            </button>
          )}
          <button
            aria-label="Cerrar notificación"
            className="shrink-0 rounded-lg px-2 py-1 text-lg leading-none text-white/80 transition hover:bg-white/20 hover:text-white"
            type="button"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
