import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { listarEmpleados, type EmpleadoDTO } from "../services/empleado.service";

interface ModalGestionOrdenProps {
  idOrden: number;
  idTecnico: number;
  diagnosticoInicial?: string | null;
  presupuestoInicial?: number | null;
  costoTotalActual?: number;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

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

export default function ModalGestionOrden({
  idOrden,
  idTecnico,
  diagnosticoInicial = null,
  presupuestoInicial = null,
  costoTotalActual = 0,
  onClose,
  onSuccess,
}: ModalGestionOrdenProps) {
  const [codigoProducto, setCodigoProducto] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [diagnostico, setDiagnostico] = useState(diagnosticoInicial ?? "");
  const [presupuesto, setPresupuesto] = useState(
    presupuestoInicial === null ? "" : String(presupuestoInicial),
  );
  const [costoManoObra, setCostoManoObra] = useState("");
  const [tecnicos, setTecnicos] = useState<EmpleadoDTO[]>([]);
  const [tecnicoSeleccionado, setTecnicoSeleccionado] = useState(String(idTecnico));
  const [cargandoTecnicos, setCargandoTecnicos] = useState(true);
  const [operacionActiva, setOperacionActiva] = useState<
    "repuesto" | "diagnostico" | "finalizar" | "tecnico" | null
  >(null);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  useEffect(() => {
    let activo = true;
    listarEmpleados()
      .then((empleados) => {
        if (activo) setTecnicos(empleados.filter((empleado) => empleado.rol === "TECNICO"));
      })
      .catch((solicitudError: unknown) => {
        if (activo) setError(mensajeDeError(solicitudError));
      })
      .finally(() => {
        if (activo) setCargandoTecnicos(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  async function completarOperacion(
    tipo: "repuesto" | "diagnostico" | "finalizar" | "tecnico",
    solicitud: () => Promise<{ status: number }>,
  ) {
    setOperacionActiva(tipo);
    setError("");
    setMensajeExito("");

    try {
      const respuesta = await solicitud();
      if (respuesta.status !== 200 && respuesta.status !== 201) {
        throw new Error("El servidor no pudo completar la operación.");
      }

      if (tipo === "repuesto") {
        setCodigoProducto("");
        setCantidad("");
        setMensajeExito("Repuesto agregado correctamente.");
        await onSuccess();
        return;
      }
      if (tipo === "diagnostico") {
        setMensajeExito("Diagnóstico guardado correctamente");
        await onSuccess();
        return;
      }
      if (tipo === "tecnico") {
        setMensajeExito("Técnico actualizado correctamente");
        await onSuccess();
        return;
      }
      if (tipo === "finalizar") {
        setCostoManoObra("");
        setMensajeExito("Reparación finalizada");
        await onSuccess();
        window.setTimeout(onClose, 2500);
      }
    } catch (solicitudError) {
      setError(mensajeDeError(solicitudError));
    } finally {
      setOperacionActiva(null);
    }
  }

  function handleDiagnostico(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tecnicoSeleccionado) {
      setError("Selecciona el técnico que realiza la reparación.");
      return;
    }
    if (!diagnostico.trim()) {
      setError("El diagnóstico es obligatorio.");
      return;
    }
    if (presupuesto === "" || Number.isNaN(Number(presupuesto))) {
      setError("El presupuesto debe ser un número no negativo.");
      return;
    }
    return completarOperacion("diagnostico", () =>
      axios.patch(`http://localhost:3000/api/ordenes-trabajo/${idOrden}/diagnostico`, {
        diagnostico: diagnostico.trim(),
        presupuesto: Number(presupuesto),
        idEmpleado: Number(tecnicoSeleccionado),
      }),
    );
  }

  function handleAgregarRepuesto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tecnicoSeleccionado) {
      setError("Selecciona el técnico que realiza la reparación.");
      return;
    }
    if (!codigoProducto.trim()) {
      setError("Ingresa el código del repuesto.");
      return;
    }
    const cantidadEntera = Number(cantidad);
    if (!Number.isInteger(cantidadEntera) || cantidadEntera <= 0) {
      setError("La cantidad del repuesto debe ser un entero mayor a cero.");
      return;
    }
    return completarOperacion("repuesto", () =>
      axios.post(`http://localhost:3000/api/ordenes-trabajo/${idOrden}/repuestos`, {
        codigoProducto: codigoProducto.trim(),
        cantidad: cantidadEntera,
        idEmpleado: Number(tecnicoSeleccionado),
      }),
    );
  }

  function handleFinalizar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tecnicoSeleccionado) {
      setError("Selecciona el técnico que realiza la reparación.");
      return;
    }
    const costoNumerico = Number(costoManoObra);
    if (costoManoObra.trim() === "" || !Number.isFinite(costoNumerico) || costoNumerico <= 0) {
      setError("El costo de mano de obra debe ser un valor numérico mayor a cero.");
      return;
    }
    return completarOperacion("finalizar", () =>
      axios.post(`http://localhost:3000/api/ordenes-trabajo/${idOrden}/finalizar`, {
        costoManoObra: costoNumerico,
        idEmpleado: Number(tecnicoSeleccionado),
      }),
    );
  }

  function handleAsignarTecnico(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tecnicoSeleccionado) {
      setError("Selecciona un técnico para la orden.");
      return;
    }
    return completarOperacion("tecnico", () =>
      axios.patch(`http://localhost:3000/api/ordenes-trabajo/${idOrden}/tecnico`, {
        idTecnico: Number(tecnicoSeleccionado),
      }),
    );
  }

  const clasesInput =
    "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && operacionActiva === null) onClose();
      }}
    >
      <section
        aria-labelledby="modal-orden-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-5xl rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">
              Orden #{idOrden} · Costo parcial: {formatoMoneda.format(costoTotalActual)}
            </p>
            <h2 id="modal-orden-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Gestionar reparación
            </h2>
          </div>
          <button
            aria-label="Cerrar ventana"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            type="button"
            onClick={onClose}
            disabled={operacionActiva !== null}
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

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="min-w-0 space-y-6">
              <form className="space-y-3" onSubmit={handleAsignarTecnico}>
                <div>
                  <h3 className="font-semibold text-slate-900">Técnico asignado</h3>
                  <select
                    className={clasesInput}
                    required
                    value={tecnicoSeleccionado}
                    onChange={(event) => setTecnicoSeleccionado(event.currentTarget.value)}
                    disabled={operacionActiva !== null || cargandoTecnicos}
                  >
                    <option value="" disabled>
                      {cargandoTecnicos ? "Cargando técnicos…" : "Selecciona un técnico"}
                    </option>
                    {tecnicos.map((tecnico) => (
                      <option key={tecnico.idEmpleado} value={tecnico.idEmpleado}>
                        {tecnico.nombreCompleto}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-50 disabled:opacity-60"
                  type="submit"
                  disabled={operacionActiva !== null || cargandoTecnicos || tecnicos.length === 0}
                >
                  {operacionActiva === "tecnico" ? "Asignando…" : "Actualizar técnico"}
                </button>
              </form>

              <div className="border-t border-slate-200" />

              <form className="space-y-4" onSubmit={handleDiagnostico}>
                <div>
                  <h3 className="font-semibold text-slate-900">Diagnóstico y presupuesto</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Registra el diagnóstico técnico y el presupuesto informado al cliente.
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700" htmlFor="diagnostico-orden">
                    Diagnóstico
                  </label>
                  <textarea
                    id="diagnostico-orden"
                    className={`${clasesInput} min-h-20 resize-y`}
                    required
                    value={diagnostico}
                    onChange={(event) => setDiagnostico(event.currentTarget.value)}
                    disabled={operacionActiva !== null}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700" htmlFor="presupuesto-orden">
                    Presupuesto
                  </label>
                  <input
                    id="presupuesto-orden"
                    className={clasesInput}
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={presupuesto}
                    onChange={(event) => setPresupuesto(event.currentTarget.value)}
                    disabled={operacionActiva !== null}
                  />
                </div>
                <button
                  className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={operacionActiva !== null}
                >
                  {operacionActiva === "diagnostico" ? "Guardando…" : "Guardar diagnóstico"}
                </button>
              </form>
            </div>

            <div className="min-w-0 space-y-6">
              <form className="space-y-4" onSubmit={handleAgregarRepuesto}>
                <div>
                  <h3 className="font-semibold text-slate-900">Agregar Repuesto</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    El stock se actualizará al guardar el repuesto.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
                  <div>
                    <label className="text-sm font-medium text-slate-700" htmlFor="codigo-repuesto">
                      Código de producto
                    </label>
                    <input
                      id="codigo-repuesto"
                      className={clasesInput}
                      type="text"
                      required
                      value={codigoProducto}
                      onChange={(event) => setCodigoProducto(event.currentTarget.value)}
                      placeholder="Ej. P001"
                      disabled={operacionActiva !== null}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700" htmlFor="cantidad-repuesto">
                      Cantidad
                    </label>
                    <input
                      id="cantidad-repuesto"
                      className={clasesInput}
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={cantidad}
                      onChange={(event) => setCantidad(event.currentTarget.value)}
                      disabled={operacionActiva !== null}
                    />
                  </div>
                  <button
                    className="w-full rounded-lg bg-slate-800 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                    type="submit"
                    disabled={operacionActiva !== null}
                  >
                    {operacionActiva === "repuesto" ? "Agregando…" : "Agregar repuesto"}
                  </button>
                </div>
              </form>

              <div className="border-t border-slate-200" />

              <form className="space-y-4" onSubmit={handleFinalizar}>
                <div>
                  <h3 className="font-semibold text-slate-900">Finalizar Reparación</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Asigna el costo de mano de obra para completar la orden.
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700" htmlFor="costo-mano-obra">
                    Costo de mano de obra
                  </label>
                  <input
                    id="costo-mano-obra"
                    className={clasesInput}
                    type="number"
                    min={0.01}
                    step="0.01"
                    required
                    value={costoManoObra}
                    onChange={(event) => setCostoManoObra(event.currentTarget.value)}
                    disabled={operacionActiva !== null}
                  />
                </div>
                <button
                  className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={operacionActiva !== null}
                >
                  {operacionActiva === "finalizar" ? "Finalizando…" : "Finalizar reparación"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {mensajeExito && (
        <p
          className="fixed right-8 top-24 z-[60] rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 shadow-lg"
          role="status"
        >
          {mensajeExito}
        </p>
      )}
    </div>
  );
}
