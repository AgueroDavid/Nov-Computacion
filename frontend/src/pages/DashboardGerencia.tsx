import { useCallback, useEffect, useState } from "react";
import axios from "axios";

interface VentasDia {
  fecha: string;
  cantidadVentas: number;
  total: number;
  efectivo: number;
  tarjetaCredito: number;
  transferencia: number;
}

interface ProductoTop {
  codigoProducto: string;
  codigoBarras: string;
  nombre: string;
  cantidadVendida: number;
  importeVendido: number;
}

interface ReporteTecnico {
  idEmpleado: number;
  nombre: string;
  apellido: string;
  totalOrdenes: number;
  pendientes: number;
  enReparacion: number;
  finalizadas: number;
  entregadas: number;
  importeTotal: number;
}

interface ErrorApi {
  error?: string;
  message?: string;
}

const API = "http://localhost:3000/api/reportes";
const moneda = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

function mensajeError(error: unknown): string {
  if (axios.isAxiosError<ErrorApi>(error)) {
    return error.response?.data?.error ?? error.response?.data?.message ?? "No se pudieron cargar los reportes.";
  }
  return error instanceof Error ? error.message : "No se pudieron cargar los reportes.";
}

export default function DashboardGerencia() {
  const [ventasDia, setVentasDia] = useState<VentasDia | null>(null);
  const [productos, setProductos] = useState<ProductoTop[]>([]);
  const [tecnicos, setTecnicos] = useState<ReporteTecnico[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [actualizado, setActualizado] = useState<Date | null>(null);

  const cargarReportes = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [ventasResponse, productosResponse, tecnicosResponse] = await Promise.all([
        axios.get<VentasDia>(`${API}/ventas-dia`),
        axios.get<ProductoTop[]>(`${API}/top-productos`),
        axios.get<ReporteTecnico[]>(`${API}/trabajos-tecnicos`),
      ]);
      setVentasDia(ventasResponse.data);
      setProductos(productosResponse.data);
      setTecnicos(tecnicosResponse.data);
      setActualizado(new Date());
    } catch (requestError) {
      setError(mensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarReportes();
  }, [cargarReportes]);

  const maxUnidades = Math.max(1, ...productos.map((producto) => producto.cantidadVendida));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Nov@ Computación</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Dashboard de Gerencia
            </h1>
            <p className="mt-2 text-slate-600">Indicadores actualizados desde ventas e inventario.</p>
          </div>
          <button
            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            type="button"
            onClick={() => void cargarReportes()}
            disabled={cargando}
          >
            {cargando ? "Actualizando…" : "Actualizar reportes"}
          </button>
        </header>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Ventas del día</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {ventasDia ? moneda.format(ventasDia.total) : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {ventasDia?.cantidadVentas ?? 0} operaciones · {ventasDia?.fecha ?? ""}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Efectivo</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {ventasDia ? moneda.format(ventasDia.efectivo) : "—"}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Tarjeta de crédito</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {ventasDia ? moneda.format(ventasDia.tarjetaCredito) : "—"}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Transferencias</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {ventasDia ? moneda.format(ventasDia.transferencia) : "—"}
            </p>
          </article>
        </section>

        <section className="grid items-start gap-6 xl:grid-cols-2">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <header className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Productos más vendidos</h2>
              <p className="mt-1 text-sm text-slate-500">Ranking histórico por unidades.</p>
            </header>
            {cargando && productos.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Cargando productos…</p>
            ) : productos.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Todavía no hay ventas registradas.</p>
            ) : (
              <ol className="divide-y divide-slate-100">
                {productos.map((producto, indice) => (
                  <li className="px-5 py-4" key={producto.codigoProducto}>
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          <span className="mr-2 text-slate-400">{indice + 1}.</span>{producto.nombre}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {producto.codigoProducto} · {producto.cantidadVendida} unidades
                        </p>
                      </div>
                      <span className="whitespace-nowrap font-semibold text-slate-700">
                        {moneda.format(producto.importeVendido)}
                      </span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${producto.cantidadVendida / maxUnidades * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </article>

          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <header className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Trabajos técnicos</h2>
              <p className="mt-1 text-sm text-slate-500">Órdenes agrupadas por técnico asignado.</p>
            </header>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Técnico</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Pend.</th>
                    <th className="px-4 py-3">Reparación</th>
                    <th className="px-4 py-3">Finaliz.</th>
                    <th className="px-4 py-3">Entreg.</th>
                    <th className="px-4 py-3">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tecnicos.map((tecnico) => (
                    <tr key={tecnico.idEmpleado}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                        {tecnico.nombre} {tecnico.apellido}
                      </td>
                      <td className="px-4 py-3">{tecnico.totalOrdenes}</td>
                      <td className="px-4 py-3">{tecnico.pendientes}</td>
                      <td className="px-4 py-3">{tecnico.enReparacion}</td>
                      <td className="px-4 py-3">{tecnico.finalizadas}</td>
                      <td className="px-4 py-3">{tecnico.entregadas}</td>
                      <td className="whitespace-nowrap px-4 py-3">{moneda.format(tecnico.importeTotal)}</td>
                    </tr>
                  ))}
                  {!cargando && tecnicos.length === 0 && (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        No hay técnicos u órdenes para mostrar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>

        {actualizado && (
          <p className="text-right text-xs text-slate-400">
            Última consulta: {actualizado.toLocaleTimeString("es-AR")}
          </p>
        )}
      </div>
    </main>
  );
}
