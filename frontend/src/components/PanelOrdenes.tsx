import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import ModalGestionOrden from "./ModalGestionOrden";
import ModalEntregaOrden, { type EntregaOrdenResultado } from "./ModalEntregaOrden";
import TicketImpresion, { type TicketOrdenDTO } from "./TicketImpresion";
import {
  descargarComprobanteRecepcionPDF,
  descargarTicketEntregaPDF,
} from "../utils/pdfComprobante";

type OrdenTrabajoDTO = TicketOrdenDTO;

interface ApiErrorDTO {
  error?: string;
  message?: string;
}

interface CambioEstadoDTO {
  id: number;
  idOrden: number;
  estado: string;
  fecha: string;
}

const API_ORDENES_URL = "http://localhost:3000/api/ordenes-trabajo";

type EstadoFiltro = "TODOS" | "PENDIENTE" | "EN_REPARACION" | "FINALIZADO";

const OPCIONES_ESTADO_FILTRO: ReadonlyArray<{ valor: EstadoFiltro; etiqueta: string }> = [
  { valor: "TODOS", etiqueta: "Todos" },
  { valor: "PENDIENTE", etiqueta: "Pendiente" },
  { valor: "EN_REPARACION", etiqueta: "En reparación" },
  { valor: "FINALIZADO", etiqueta: "Finalizado" },
];

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

function obtenerMensajeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorDTO>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo completar la solicitud.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

interface PanelOrdenesProps {
  refreshKey?: number;
}

export default function PanelOrdenes({ refreshKey = 0 }: PanelOrdenesProps) {
  const [ordenes, setOrdenes] = useState<OrdenTrabajoDTO[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ordenActualizando, setOrdenActualizando] = useState<number | null>(null);
  const [ordenDescargandoPdf, setOrdenDescargandoPdf] = useState<number | null>(null);
  const [ordenGestionada, setOrdenGestionada] = useState<number | null>(null);
  const [ordenParaEntregar, setOrdenParaEntregar] = useState<TicketOrdenDTO | null>(null);
  const [ordenParaImprimir, setOrdenParaImprimir] = useState<TicketOrdenDTO | null>(null);
  const [ordenHistorial, setOrdenHistorial] = useState<number | null>(null);
  const [historial, setHistorial] = useState<CambioEstadoDTO[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState("");
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltro>("TODOS");

  const hayFiltrosActivos = busqueda.trim() !== "" || estadoFiltro !== "TODOS";

  const ordenesFiltradas = useMemo(() => {
    const q = busqueda.trim();
    const esPrefijoOrden = /^#\d+$/.test(q);
    const esNumerica = /^\d+$/.test(q);
    const dniConSeparadores = !esNumerica && /^[\d.\s]+$/.test(q) ? q.replace(/[.\s]/g, "") : "";
    const terminoTexto = normalizarTexto(q);

    return ordenes.filter((orden) => {
      if (estadoFiltro !== "TODOS" && orden.estado !== estadoFiltro) {
        return false;
      }
      if (!q) return true;

      if (esPrefijoOrden) {
        return String(orden.nroOrden) === q.slice(1);
      }

      if (esNumerica) {
        if (q.length <= 5) {
          return String(orden.nroOrden) === q;
        }
        const dniNormalizado = (orden.dniCliente ?? "").replace(/[.\s]/g, "");
        return String(orden.nroOrden) === q || (dniNormalizado !== "" && dniNormalizado.includes(q));
      }

      if (dniConSeparadores.length >= 6) {
        const dniNormalizado = (orden.dniCliente ?? "").replace(/[.\s]/g, "");
        return dniNormalizado !== "" && dniNormalizado.includes(dniConSeparadores);
      }

      const nombreCompleto = normalizarTexto(orden.nombreCliente ?? "");
      const equipo = normalizarTexto(orden.equipo);
      const modelo = normalizarTexto(orden.modelo);

      return (
        (nombreCompleto !== "" && nombreCompleto.includes(terminoTexto)) ||
        equipo.includes(terminoTexto) ||
        modelo.includes(terminoTexto) ||
        `${equipo} ${modelo}`.includes(terminoTexto)
      );
    });
  }, [ordenes, busqueda, estadoFiltro]);

  const cargarOrdenes = useCallback(async () => {
    setCargando(true);
    try {
      const respuesta = await axios.get<OrdenTrabajoDTO[]>(API_ORDENES_URL);
      setOrdenes(respuesta.data);
      setError("");
    } catch (solicitudError) {
      setError(obtenerMensajeError(solicitudError));
    } finally {
      setCargando(false);
    }
  }, []);

  const cerrarTicket = useCallback(() => setOrdenParaImprimir(null), []);

  const manejarEntrega = useCallback(
    (resultado: EntregaOrdenResultado) => {
      if (ordenParaEntregar !== null) {
        setOrdenParaImprimir({
          ...ordenParaEntregar,
          estado: "FINALIZADO",
          costoTotal: resultado.importeCobrado,
          fechaEntrega: resultado.fechaEntrega,
          metodoPagoEntrega: resultado.metodoPago,
          idVendedorEntrega: resultado.idVendedor,
          nombreVendedorEntrega: resultado.nombreVendedor,
        });
      }
      setOrdenParaEntregar(null);
      void cargarOrdenes();
    },
    [cargarOrdenes, ordenParaEntregar],
  );

  useEffect(() => {
    void cargarOrdenes();
  }, [cargarOrdenes, refreshKey]);

  async function iniciarReparacion(orden: OrdenTrabajoDTO) {
    setOrdenActualizando(orden.nroOrden);
    setError("");
    try {
      await axios.patch(`${API_ORDENES_URL}/${orden.nroOrden}/estado`, {
        estado: "EN_REPARACION",
        idEmpleado: orden.idTecnico,
      });
      await cargarOrdenes();
    } catch (solicitudError) {
      setError(obtenerMensajeError(solicitudError));
    } finally {
      setOrdenActualizando(null);
    }
  }

  async function descargarPdfOrden(orden: OrdenTrabajoDTO) {
    setOrdenDescargandoPdf(orden.nroOrden);
    setError("");
    try {
      if (orden.fechaEntrega) {
        let ordenCompleta = orden;
        if (!Array.isArray(orden.repuestos)) {
          const respuesta = await axios.get<OrdenTrabajoDTO[]>(API_ORDENES_URL);
          const encontrada = respuesta.data.find((item) => item.nroOrden === orden.nroOrden);
          if (encontrada) {
            ordenCompleta = encontrada;
          }
        }
        descargarTicketEntregaPDF(ordenCompleta);
      } else {
        descargarComprobanteRecepcionPDF(orden);
      }
    } catch (solicitudError) {
      setError(obtenerMensajeError(solicitudError));
    } finally {
      setOrdenDescargandoPdf(null);
    }
  }

  async function verHistorial(idOrden: number) {
    setOrdenHistorial(idOrden);
    setHistorial([]);
    setErrorHistorial("");
    setCargandoHistorial(true);
    try {
      const response = await axios.get<CambioEstadoDTO[]>(
        `${API_ORDENES_URL}/${idOrden}/historial`,
      );
      setHistorial(response.data);
    } catch (requestError) {
      setErrorHistorial(obtenerMensajeError(requestError));
    } finally {
      setCargandoHistorial(false);
    }
  }

  return (
    <>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
      <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Órdenes de trabajo</h2>
          <p className="mt-1 text-sm text-slate-500">
            Consulta el estado y gestiona las reparaciones pendientes.
          </p>
        </div>
        <button
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          type="button"
          onClick={() => void cargarOrdenes()}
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

      <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1">
            <label className="sr-only" htmlFor="buscar-ordenes">
              Buscar órdenes de trabajo
            </label>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
            </svg>
            <input
              id="buscar-ordenes"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              placeholder="Buscar por N° de orden, DNI, cliente o equipo..."
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.currentTarget.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar órdenes por estado">
            {OPCIONES_ESTADO_FILTRO.map((opcion) => (
              <button
                key={opcion.valor}
                aria-pressed={estadoFiltro === opcion.valor}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  estadoFiltro === opcion.valor
                    ? "bg-blue-700 text-white shadow-sm"
                    : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
                type="button"
                onClick={() => setEstadoFiltro(opcion.valor)}
              >
                {opcion.etiqueta}
              </button>
            ))}
            {hayFiltrosActivos && (
              <button
                className="ml-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                type="button"
                onClick={() => {
                  setBusqueda("");
                  setEstadoFiltro("TODOS");
                }}
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Mostrando {ordenesFiltradas.length} de {ordenes.length} {ordenes.length === 1 ? "orden" : "órdenes"}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-6 py-4">Nro. orden</th>
              <th className="px-6 py-4">Cliente</th>
              <th className="px-6 py-4">Equipo / modelo</th>
              <th className="min-w-56 px-6 py-4">Falla reportada</th>
              <th className="px-6 py-4">Estado</th>
              <th className="whitespace-nowrap px-6 py-4">Costo total</th>
              <th className="px-6 py-4"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cargando && ordenes.length === 0 ? (
              <tr>
                <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={7}>
                  Cargando órdenes…
                </td>
              </tr>
            ) : ordenes.length === 0 ? (
              <tr>
                <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={7}>
                  No hay órdenes de trabajo registradas.
                </td>
              </tr>
            ) : ordenesFiltradas.length === 0 ? (
              <tr>
                <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={7}>
                  No se encontraron órdenes que coincidan con el filtro aplicado.
                </td>
              </tr>
            ) : (
              ordenesFiltradas.map((orden) => (
                <tr className="align-middle" key={orden.nroOrden}>
                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                    #{orden.nroOrden}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-700">
                    <span className="font-medium">
                      {orden.nombreCliente ?? `Cliente #${orden.idCliente}`}
                    </span>
                    {orden.dniCliente && (
                      <span className="block text-xs text-slate-500">DNI {orden.dniCliente}</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-700">
                    <span className="font-medium">{orden.equipo}</span>
                    <span className="block text-xs text-slate-500">{orden.modelo}</span>
                  </td>
                  <td className="max-w-sm px-6 py-4 text-sm text-slate-600">
                    {orden.fallaReportada}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      orden.estado === "PENDIENTE"
                        ? "bg-amber-100 text-amber-800"
                        : orden.estado === "EN_REPARACION"
                          ? "bg-blue-100 text-blue-800"
                          : orden.estado === "FINALIZADO"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                    }`}>
                      {orden.estado.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-700">
                    {formatoMoneda.format(orden.costoTotal)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    {orden.estado === "PENDIENTE" && (
                      <button
                        className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        onClick={() => void iniciarReparacion(orden)}
                        disabled={ordenActualizando === orden.nroOrden}
                      >
                        {ordenActualizando === orden.nroOrden
                          ? "Iniciando…"
                          : "Iniciar Reparación"}
                      </button>
                    )}
                    {orden.estado === "EN_REPARACION" && (
                      <button
                        className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
                        type="button"
                        onClick={() => setOrdenGestionada(orden.nroOrden)}
                      >
                        Gestionar
                      </button>
                    )}
                    {orden.estado === "FINALIZADO" && (
                      <button
                        className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-900"
                        type="button"
                        onClick={() => setOrdenParaImprimir(orden)}
                      >
                        Imprimir Ticket
                      </button>
                    )}
                    {orden.estado === "FINALIZADO" && !orden.fechaEntrega && (
                      <button
                        className="ml-2 rounded-lg bg-purple-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-purple-800"
                        type="button"
                        onClick={() => setOrdenParaEntregar(orden)}
                      >
                        Cobrar y Entregar
                      </button>
                    )}
                    {orden.estado === "FINALIZADO" && orden.fechaEntrega && (
                      <button
                        className="ml-2 inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
                        type="button"
                        disabled
                        title={`Cobro y retiro registrados el ${new Date(orden.fechaEntrega).toLocaleString("es-AR")}`}
                      >
                        ✓ Cobro y retiro registrados
                      </button>
                    )}
                    <button
                      className="ml-2 inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                      type="button"
                      title={
                        orden.fechaEntrega
                          ? "Descargar ticket de entrega (PDF)"
                          : "Descargar comprobante de recepción (PDF)"
                      }
                      aria-label={
                        orden.fechaEntrega
                          ? `Descargar ticket de entrega PDF de la orden #${orden.nroOrden}`
                          : `Descargar comprobante de recepción PDF de la orden #${orden.nroOrden}`
                      }
                      onClick={() => void descargarPdfOrden(orden)}
                      disabled={ordenDescargandoPdf === orden.nroOrden}
                    >
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                        />
                      </svg>
                      <span>{ordenDescargandoPdf === orden.nroOrden ? "…" : "PDF"}</span>
                    </button>
                    <button
                      className="ml-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      type="button"
                      onClick={() => void verHistorial(orden.nroOrden)}
                    >
                      Ver Historial
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
    {ordenGestionada !== null && (
      <ModalGestionOrden
        idOrden={ordenGestionada}
        idTecnico={ordenes.find((orden) => orden.nroOrden === ordenGestionada)?.idTecnico ?? 0}
        diagnosticoInicial={
          ordenes.find((orden) => orden.nroOrden === ordenGestionada)?.diagnostico ?? null
        }
        presupuestoInicial={
          ordenes.find((orden) => orden.nroOrden === ordenGestionada)?.presupuesto ?? null
        }
        costoTotalActual={
          ordenes.find((orden) => orden.nroOrden === ordenGestionada)?.costoTotal ?? 0
        }
        onClose={() => setOrdenGestionada(null)}
        onSuccess={cargarOrdenes}
      />
    )}
    {ordenParaEntregar !== null && (
      <ModalEntregaOrden
        orden={ordenParaEntregar}
        onClose={() => setOrdenParaEntregar(null)}
        onDelivered={manejarEntrega}
      />
    )}
    {ordenParaImprimir !== null && (
      <TicketImpresion orden={ordenParaImprimir} onClose={cerrarTicket} />
    )}
    {ordenHistorial !== null && (
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        role="presentation"
        onClick={(event) => {
          if (event.target === event.currentTarget) setOrdenHistorial(null);
        }}
      >
        <section
          className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="historial-orden-titulo"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-blue-700">Orden #{ordenHistorial}</p>
              <h3 id="historial-orden-titulo" className="mt-1 text-xl font-semibold text-slate-900">
                Historial de estados
              </h3>
            </div>
            <button
              className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
              type="button"
              aria-label="Cerrar historial"
              onClick={() => setOrdenHistorial(null)}
            >
              ×
            </button>
          </div>

          {errorHistorial && (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {errorHistorial}
            </p>
          )}
          {cargandoHistorial ? (
            <p className="py-8 text-center text-sm text-slate-500">Cargando historial…</p>
          ) : historial.length === 0 && !errorHistorial ? (
            <p className="py-8 text-center text-sm text-slate-500">La orden aún no tiene cambios de estado.</p>
          ) : (
            <ol className="mt-6 space-y-5">
              {historial.map((cambio, indice) => (
                <li className="relative flex gap-4" key={cambio.id}>
                  {indice < historial.length - 1 && (
                    <span className="absolute left-[7px] top-5 h-full w-px bg-slate-200" aria-hidden="true" />
                  )}
                  <span className="relative mt-1 h-4 w-4 shrink-0 rounded-full border-4 border-blue-100 bg-blue-600" />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{cambio.estado.replaceAll("_", " ")}</p>
                    <time className="mt-1 block text-sm text-slate-500" dateTime={cambio.fecha}>
                      {new Date(cambio.fecha).toLocaleString("es-AR", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    )}
    </>
  );
}
