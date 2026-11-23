import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";

export interface PoliticaComercialDTO {
  descuentoEfectivoPorcentaje: number;
  descuentoEmpleadoPorcentaje: number;
  interesTarjetaPorcentaje: number;
}

interface ModalPoliticaComercialProps {
  onClose: () => void;
  onSaved: (politica: PoliticaComercialDTO) => void;
}

interface ErrorApi {
  error?: string;
  message?: string;
}

const API_POLITICA_URL = "http://localhost:3000/api/ventas/politica";

function obtenerMensajeError(error: unknown): string {
  if (axios.isAxiosError<ErrorApi>(error)) {
    return (
      error.response?.data?.error ??
      error.response?.data?.message ??
      "No se pudo completar la operación."
    );
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function ModalPoliticaComercial({
  onClose,
  onSaved,
}: ModalPoliticaComercialProps) {
  const [descuentoEfectivo, setDescuentoEfectivo] = useState("10");
  const [descuentoEmpleado, setDescuentoEmpleado] = useState("20");
  const [interesTarjeta, setInteresTarjeta] = useState("0");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    axios
      .get<PoliticaComercialDTO>(API_POLITICA_URL)
      .then((respuesta) => {
        if (!activo) return;
        setDescuentoEfectivo(String(respuesta.data.descuentoEfectivoPorcentaje));
        setDescuentoEmpleado(String(respuesta.data.descuentoEmpleadoPorcentaje));
        setInteresTarjeta(String(respuesta.data.interesTarjetaPorcentaje));
      })
      .catch((solicitudError: unknown) => {
        if (activo) setError(obtenerMensajeError(solicitudError));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const manejarEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !guardando) onClose();
    };
    window.addEventListener("keydown", manejarEscape);
    return () => window.removeEventListener("keydown", manejarEscape);
  }, [guardando, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const efectivoNum = Number(descuentoEfectivo);
    const empleadoNum = Number(descuentoEmpleado);
    const interesNum = Number(interesTarjeta);

    if (!Number.isFinite(efectivoNum) || efectivoNum < 0 || efectivoNum > 100) {
      setError("El descuento por efectivo debe ser un número entre 0 y 100.");
      return;
    }
    if (!Number.isFinite(empleadoNum) || empleadoNum < 0 || empleadoNum > 100) {
      setError("El descuento para empleados debe ser un número entre 0 y 100.");
      return;
    }
    if (!Number.isFinite(interesNum) || interesNum < 0 || interesNum > 100) {
      setError("El interés de tarjeta de crédito debe ser un número entre 0 y 100.");
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await axios.put<PoliticaComercialDTO>(API_POLITICA_URL, {
        descuentoEfectivoPorcentaje: efectivoNum,
        descuentoEmpleadoPorcentaje: empleadoNum,
        interesTarjetaPorcentaje: interesNum,
      });
      onSaved(respuesta.data);
      onClose();
    } catch (solicitudError) {
      setError(obtenerMensajeError(solicitudError));
    } finally {
      setGuardando(false);
    }
  }

  const clasesInput =
    "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        aria-labelledby="modal-politica-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">Configuración de Ventas</p>
            <h2 id="modal-politica-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Política Comercial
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
          <p className="text-sm text-slate-600">
            Ajustá los porcentajes aplicados automáticamente en el Punto de Venta sin modificar el código del sistema.
          </p>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          {cargando ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Cargando política comercial vigente…
            </p>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="desc-efectivo">
                  Descuento por pago en efectivo (%)
                </label>
                <input
                  id="desc-efectivo"
                  className={clasesInput}
                  max={100}
                  min={0}
                  required
                  step="0.5"
                  type="number"
                  value={descuentoEfectivo}
                  onChange={(event) => setDescuentoEfectivo(event.currentTarget.value)}
                  disabled={guardando}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="desc-empleado">
                  Descuento por compra de empleado (%)
                </label>
                <input
                  id="desc-empleado"
                  className={clasesInput}
                  max={100}
                  min={0}
                  required
                  step="0.5"
                  type="number"
                  value={descuentoEmpleado}
                  onChange={(event) => setDescuentoEmpleado(event.currentTarget.value)}
                  disabled={guardando}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="interes-tarjeta">
                  Interés por pago con tarjeta de crédito (%)
                </label>
                <input
                  id="interes-tarjeta"
                  className={clasesInput}
                  max={100}
                  min={0}
                  required
                  step="0.5"
                  type="number"
                  value={interesTarjeta}
                  onChange={(event) => setInteresTarjeta(event.currentTarget.value)}
                  disabled={guardando}
                />
              </div>

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  type="button"
                  onClick={onClose}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={guardando}
                >
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </button>
              </footer>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
