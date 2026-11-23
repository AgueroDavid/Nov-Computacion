import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { listarEmpleados, type EmpleadoDTO } from "../services/empleado.service";
import { useAuth } from "../context/AuthContext";
import type { TicketOrdenDTO } from "./TicketImpresion";

export interface EntregaOrdenResultado {
  importeCobrado: number;
  metodoPago: string;
  fechaEntrega: string | null;
  idVendedor: number | null;
  nombreVendedor: string | null;
}

interface ModalEntregaOrdenProps {
  orden: TicketOrdenDTO;
  onClose: () => void;
  onDelivered: (resultado: EntregaOrdenResultado) => void;
}

interface ApiErrorRespuesta {
  error?: string;
  message?: string;
}

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorRespuesta>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo completar la operación.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function ModalEntregaOrden({
  orden,
  onClose,
  onDelivered,
}: ModalEntregaOrdenProps) {
  const { operador } = useAuth();
  const idOrden = orden.nroOrden;
  const costoTotal = orden.costoTotal;
  const [vendedores, setVendedores] = useState<EmpleadoDTO[]>([]);
  const [vendedorSeleccionado, setVendedorSeleccionado] = useState("");
  const [metodoPago, setMetodoPago] = useState("");
  const [cargandoVendedores, setCargandoVendedores] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    const cargarVendedores = async () => {
      try {
        const empleados = await listarEmpleados();
        if (!activo) return;
        const vendedoresActivos = empleados.filter((empleado) => empleado.rol === "VENDEDOR");
        setVendedores(vendedoresActivos);
        if (
          operador?.rol === "VENDEDOR" &&
          vendedoresActivos.some((vendedor) => vendedor.idEmpleado === operador.idEmpleado)
        ) {
          setVendedorSeleccionado(String(operador.idEmpleado));
        }
      } catch (solicitudError) {
        if (!activo) return;
        setVendedores([]);
        setError(mensajeDeError(solicitudError));
        console.error("No se pudieron cargar los vendedores:", solicitudError);
      } finally {
        if (activo) setCargandoVendedores(false);
      }
    };

    void cargarVendedores();

    return () => {
      activo = false;
    };
  }, [operador]);

  async function handleEntrega(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vendedorSeleccionado) {
      setError("Selecciona un vendedor para la entrega.");
      return;
    }
    if (!metodoPago) {
      setError("Selecciona un método de pago.");
      return;
    }

    setEnviando(true);
    setError("");

    try {
      const respuesta = await axios.post(
        `http://localhost:3000/api/ordenes-trabajo/${idOrden}/entregar`,
        {
          idVendedor: Number(vendedorSeleccionado),
          metodoPago,
        },
      );
      if (respuesta.status !== 200 && respuesta.status !== 201) {
        throw new Error("El servidor no pudo completar la operación.");
      }
      const datos = respuesta.data as {
        importeCobrado?: number;
        metodoPago?: string;
        fechaEntrega?: string | null;
        idVendedor?: number | null;
      };
      const vendedor = vendedores.find(
        (empleado) => empleado.idEmpleado === Number(vendedorSeleccionado),
      );
      onDelivered({
        importeCobrado: datos.importeCobrado ?? orden.costoTotal,
        metodoPago: datos.metodoPago ?? metodoPago,
        fechaEntrega: datos.fechaEntrega ?? new Date().toISOString(),
        idVendedor: datos.idVendedor ?? Number(vendedorSeleccionado),
        nombreVendedor: vendedor?.nombreCompleto ?? null,
      });
      onClose();
    } catch (solicitudError) {
      setError(mensajeDeError(solicitudError));
    } finally {
      setEnviando(false);
    }
  }

  const clasesInput =
    "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !enviando) onClose();
      }}
    >
      <section
        aria-labelledby="modal-entrega-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">Orden #{idOrden}</p>
            <h2 id="modal-entrega-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Cobrar y Entregar
            </h2>
          </div>
          <button
            aria-label="Cerrar ventana"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            type="button"
            onClick={onClose}
            disabled={enviando}
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </header>

        <div className="space-y-6 p-6">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="space-y-2 rounded-lg bg-slate-50 px-4 py-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Equipo</p>
                <p className="font-medium text-slate-900">
                  {orden.equipo} · {orden.modelo}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Cliente</p>
                <p className="font-medium text-slate-900">
                  {orden.nombreCliente ?? `#${orden.idCliente}`}
                </p>
                {orden.dniCliente && (
                  <p className="text-xs text-slate-500">DNI {orden.dniCliente}</p>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-500">Diagnóstico</p>
              <p className="text-sm text-slate-800">
                {orden.diagnostico ?? "Sin diagnóstico registrado"}
              </p>
            </div>
            {orden.presupuesto !== null && orden.presupuesto !== undefined && (
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-500">Presupuesto informado</p>
                <p className="text-sm font-medium text-slate-800">
                  {formatoMoneda.format(orden.presupuesto)}
                </p>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 text-xs text-slate-600">
              <span>Mano de obra</span>
              <span>{formatoMoneda.format(orden.costoManoObra)}</span>
            </div>
            {orden.repuestos.length > 0 && (
              <div className="flex items-center justify-between gap-4 text-xs text-slate-600">
                <span>Repuestos ({orden.repuestos.length})</span>
                <span>
                  {formatoMoneda.format(
                    orden.repuestos.reduce((acc, rep) => acc + rep.subtotal, 0),
                  )}
                </span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2">
              <p className="text-sm text-slate-500">Total a cobrar</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatoMoneda.format(costoTotal)}
              </p>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleEntrega}>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="vendedor-entrega">
                Vendedor
              </label>
              <select
                id="vendedor-entrega"
                className={clasesInput}
                required
                value={vendedorSeleccionado}
                onChange={(event) => setVendedorSeleccionado(event.currentTarget.value)}
                disabled={enviando || cargandoVendedores}
              >
                <option value="" disabled>
                  {cargandoVendedores ? "Cargando vendedores…" : "Selecciona un vendedor"}
                </option>
                {vendedores.map((vendedor) => (
                  <option key={vendedor.idEmpleado} value={vendedor.idEmpleado}>
                    {vendedor.nombreCompleto}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="metodo-pago">
                Método de pago
              </label>
              <select
                id="metodo-pago"
                className={clasesInput}
                required
                value={metodoPago}
                onChange={(event) => setMetodoPago(event.currentTarget.value)}
                disabled={enviando}
              >
                <option value="" disabled>
                  Selecciona un método de pago
                </option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TARJETA_CREDITO">Tarjeta de crédito</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>
            </div>

            <button
              className="rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={enviando || cargandoVendedores || vendedores.length === 0}
            >
              {enviando ? "Procesando…" : "Cobrar y Entregar"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
