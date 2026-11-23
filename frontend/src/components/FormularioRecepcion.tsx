import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import TicketRecepcion, { type DatosTicketRecepcion } from "./TicketRecepcion";
import { useAuth } from "../context/AuthContext";
import { listarEmpleados, type EmpleadoDTO } from "../services/empleado.service";

interface ClienteResultado {
  idCliente: number;
  nombre: string;
  apellido: string;
  dni: string;
  direccion: string;
  telefono: string;
  codigoPostal: string;
  correo?: string | null;
}

interface OrdenCreadaRespuesta {
  nroOrden: number;
  estado: string;
}

interface ApiErrorRespuesta {
  error?: string;
  message?: string;
}

function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorRespuesta>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo completar la solicitud.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

interface FormularioRecepcionProps {
  onNuevoCliente: () => void;
  onOrdenCreada?: () => void;
}

export default function FormularioRecepcion({
  onNuevoCliente,
  onOrdenCreada,
}: FormularioRecepcionProps) {
  const { operador } = useAuth();
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [clienteSeleccionado, setClienteSeleccionado] = useState<ClienteResultado | null>(null);
  const [resultadosCliente, setResultadosCliente] = useState<ClienteResultado[]>([]);
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState("");
  const [idTecnico, setIdTecnico] = useState<number | null>(null);
  const [idVendedor, setIdVendedor] = useState<number | null>(null);
  const [tecnicos, setTecnicos] = useState<EmpleadoDTO[]>([]);
  const [vendedores, setVendedores] = useState<EmpleadoDTO[]>([]);
  const [cargandoEmpleados, setCargandoEmpleados] = useState(true);
  const [equipo, setEquipo] = useState("");
  const [modelo, setModelo] = useState("");
  const [fallaReportada, setFallaReportada] = useState("");
  const [fechaAproxSalida, setFechaAproxSalida] = useState("");
  const [fechaMinima] = useState(() => new Date().toISOString().slice(0, 10));
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [ticket, setTicket] = useState<DatosTicketRecepcion | null>(null);
  const cerrarTicket = useCallback(() => setTicket(null), []);

  useEffect(() => {
    let activo = true;
    listarEmpleados()
      .then((lista) => {
        if (!activo) return;
        const listaTecnicos = lista.filter((empleado) => empleado.rol === "TECNICO");
        const listaVendedores = lista.filter((empleado) => empleado.rol === "VENDEDOR");
        setTecnicos(listaTecnicos);
        setVendedores(listaVendedores);
        if (
          operador?.rol === "VENDEDOR" &&
          listaVendedores.some((vendedor) => vendedor.idEmpleado === operador.idEmpleado)
        ) {
          setIdVendedor(operador.idEmpleado);
        }
      })
      .catch((error: unknown) => {
        if (activo) {
          setEsError(true);
          setMensaje(mensajeDeError(error));
        }
      })
      .finally(() => {
        if (activo) setCargandoEmpleados(false);
      });

    return () => {
      activo = false;
    };
  }, [operador]);

  useEffect(() => {
    const termino = busquedaCliente.trim();
    if (clienteSeleccionado || termino.length < 2) {
      setResultadosCliente([]);
      setBuscandoCliente(false);
      setErrorBusqueda("");
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setBuscandoCliente(true);
      setErrorBusqueda("");
      try {
        const respuesta = await axios.get<ClienteResultado[]>(
          "http://localhost:3000/api/clientes/buscar",
          { params: { q: termino }, signal: controller.signal },
        );
        setResultadosCliente(respuesta.data);
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorBusqueda(mensajeDeError(error));
          setResultadosCliente([]);
        }
      } finally {
        if (!controller.signal.aborted) setBuscandoCliente(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [busquedaCliente, clienteSeleccionado]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensaje("");
    setEsError(false);

    if (!clienteSeleccionado) {
      setEsError(true);
      setMensaje("Busca y selecciona un cliente registrado antes de continuar.");
      return;
    }
    if (idVendedor === null) {
      setEsError(true);
      setMensaje("Selecciona el vendedor que registra el ingreso.");
      return;
    }
    if (idTecnico === null) {
      setEsError(true);
      setMensaje("Selecciona el técnico que recibirá el equipo.");
      return;
    }

    setEnviando(true);
    try {
      const salidaAproximada = fechaAproxSalida
        ? new Date(`${fechaAproxSalida}T23:59:00`).toISOString()
        : null;
      const respuesta = await axios.post<OrdenCreadaRespuesta>(
        "http://localhost:3000/api/ordenes-trabajo",
        {
          idCliente: clienteSeleccionado.idCliente,
          idVendedor,
          idTecnico,
          equipo: equipo.trim(),
          modelo: modelo.trim(),
          fallaReportada: fallaReportada.trim(),
          fechaAproxSalida: salidaAproximada,
        },
      );

      if (respuesta.status !== 201) {
        throw new Error("El servidor no pudo registrar la orden.");
      }

      const nuevoTicket: DatosTicketRecepcion = {
        nroOrden: respuesta.data.nroOrden,
        fecha: new Date().toISOString(),
        cliente: clienteSeleccionado,
        equipo: equipo.trim(),
        modelo: modelo.trim(),
        fallaReportada: fallaReportada.trim(),
        fechaAproxSalida: salidaAproximada,
        idEmpleado: idTecnico,
        nombreEmpleado: tecnicos.find((empleado) => empleado.idEmpleado === idTecnico)?.nombreCompleto
          ?? `Empleado #${idTecnico}`,
        nombreVendedor: vendedores.find((empleado) => empleado.idEmpleado === idVendedor)?.nombreCompleto
          ?? null,
      };
      setTicket(nuevoTicket);
      onOrdenCreada?.();
      setMensaje(`Orden #${respuesta.data.nroOrden} creada. Imprime ambas copias.`);
      setClienteSeleccionado(null);
      setBusquedaCliente("");
      setIdTecnico(null);
      setIdVendedor(
        operador?.rol === "VENDEDOR" &&
          vendedores.some((vendedor) => vendedor.idEmpleado === operador.idEmpleado)
          ? operador.idEmpleado
          : null,
      );
      setEquipo("");
      setModelo("");
      setFallaReportada("");
      setFechaAproxSalida("");
    } catch (error) {
      setEsError(true);
      setMensaje(mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  }

  const clasesCampo =
    "mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/60 sm:p-6">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">Datos de recepción</h2>
          <p className="mt-1 text-sm text-slate-500">
            Selecciona el cliente e ingresa los datos del equipo y la falla.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="busqueda-cliente" className="text-sm font-medium text-slate-700">
              Buscar cliente por nombre o apellido
            </label>
            <div className="flex items-start gap-2">
              <div className="relative min-w-0 flex-1">
                <input
                  id="busqueda-cliente"
                  className={clasesCampo}
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={resultadosCliente.length > 0}
              autoComplete="off"
              required
              value={busquedaCliente}
              onChange={(event) => {
                setClienteSeleccionado(null);
                setBusquedaCliente(event.currentTarget.value);
              }}
              placeholder="Escribe al menos dos caracteres…"
              disabled={enviando}
            />

            {buscandoCliente && (
              <p className="mt-2 text-xs text-slate-500">Buscando clientes…</p>
            )}
            {errorBusqueda && (
              <p className="mt-2 text-xs text-red-600" role="alert">{errorBusqueda}</p>
            )}
            {clienteSeleccionado && (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                Cliente seleccionado · DNI {clienteSeleccionado.dni}
              </p>
            )}

            {resultadosCliente.length > 0 && !clienteSeleccionado && (
              <ul
                className="absolute left-0 right-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                role="listbox"
                aria-label="Resultados de clientes"
              >
                {resultadosCliente.map((cliente) => (
                  <li key={cliente.idCliente} role="option" aria-selected={false}>
                    <button
                      className="flex w-full flex-col px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                      type="button"
                      onClick={() => {
                        setClienteSeleccionado(cliente);
                        setBusquedaCliente(`${cliente.nombre} ${cliente.apellido}`);
                        setResultadosCliente([]);
                      }}
                    >
                      <span className="text-sm font-semibold text-slate-900">
                        {cliente.nombre} {cliente.apellido}
                      </span>
                      <span className="mt-0.5 text-xs text-slate-500">
                        DNI {cliente.dni} · Tel. {cliente.telefono}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {busquedaCliente.trim().length >= 2 && !buscandoCliente && !clienteSeleccionado && resultadosCliente.length === 0 && !errorBusqueda && (
              <p className="mt-2 text-xs text-slate-500">No se encontraron clientes coincidentes.</p>
            )}
              </div>

              <button
                className="mt-2 inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-2.5 text-sm font-semibold text-blue-800 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-4 focus:ring-blue-100"
                type="button"
                aria-label="Registrar Nuevo Cliente"
                title="Registrar Nuevo Cliente"
                onClick={onNuevoCliente}
              >
                <span aria-hidden="true" className="text-base leading-none">+</span>
                <span>Nuevo</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="vendedor-registro" className="text-sm font-medium text-slate-700">
                Vendedor que registra
              </label>
              <select
                id="vendedor-registro"
                className={clasesCampo}
                required
                value={idVendedor ?? ""}
                onChange={(event) => setIdVendedor(event.currentTarget.value ? Number(event.currentTarget.value) : null)}
                disabled={enviando}
              >
                <option value="" disabled>
                  {cargandoEmpleados ? "Cargando vendedores…" : "Selecciona un vendedor"}
                </option>
                {vendedores.map((vendedor) => (
                  <option key={vendedor.idEmpleado} value={vendedor.idEmpleado}>
                    {vendedor.nombreCompleto}
                  </option>
                ))}
              </select>
              {!cargandoEmpleados && vendedores.length === 0 && (
                <p className="mt-1 text-xs text-red-600">No hay vendedores disponibles.</p>
              )}
            </div>
            <div>
              <label htmlFor="tecnico-asignado" className="text-sm font-medium text-slate-700">
                Técnico asignado
              </label>
              <select
                id="tecnico-asignado"
                className={clasesCampo}
                required
                value={idTecnico ?? ""}
                onChange={(event) => setIdTecnico(event.currentTarget.value ? Number(event.currentTarget.value) : null)}
                disabled={enviando}
              >
                <option value="" disabled>
                  {cargandoEmpleados ? "Cargando técnicos…" : "Selecciona un técnico"}
                </option>
                {tecnicos.map((tecnico) => (
                  <option key={tecnico.idEmpleado} value={tecnico.idEmpleado}>
                    {tecnico.nombreCompleto}
                  </option>
                ))}
              </select>
              {!cargandoEmpleados && tecnicos.length === 0 && (
                <p className="mt-1 text-xs text-red-600">No hay técnicos disponibles.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="equipo" className="text-sm font-medium text-slate-700">
                Equipo
              </label>
              <input
                id="equipo"
                className={clasesCampo}
                type="text"
                required
                value={equipo}
                onChange={(event) => setEquipo(event.currentTarget.value)}
                placeholder="Ej. Notebook"
                disabled={enviando}
              />
            </div>

            <div>
              <label htmlFor="modelo" className="text-sm font-medium text-slate-700">
                Modelo
              </label>
              <input
                id="modelo"
                className={clasesCampo}
                type="text"
                required
                value={modelo}
                onChange={(event) => setModelo(event.currentTarget.value)}
                placeholder="Ej. ThinkPad E14"
                disabled={enviando}
              />
            </div>
          </div>

          <div>
            <label htmlFor="falla-reportada" className="text-sm font-medium text-slate-700">
              Falla reportada
            </label>
            <textarea
              id="falla-reportada"
              className={`${clasesCampo} min-h-24 resize-y`}
              required
              minLength={5}
              placeholder="Describe el problema que presenta el equipo…"
              value={fallaReportada}
              onChange={(event) => setFallaReportada(event.currentTarget.value)}
              disabled={enviando}
            />
          </div>

          <div>
            <label htmlFor="fecha-aprox-salida" className="text-sm font-medium text-slate-700">
              Fecha aproximada de salida
            </label>
            <input
              id="fecha-aprox-salida"
              className={clasesCampo}
              type="date"
              min={fechaMinima}
              value={fechaAproxSalida}
              onChange={(event) => setFechaAproxSalida(event.currentTarget.value)}
              disabled={enviando}
            />
            <p className="mt-1 text-xs text-slate-500">
              Opcional. Se informa al cliente en el comprobante de recepción.
            </p>
          </div>

          <button
            className="inline-flex w-full items-center justify-center rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            type="submit"
            disabled={enviando || !clienteSeleccionado}
          >
            {enviando ? "Registrando…" : "Registrar Ingreso"}
          </button>

          {mensaje && (
            <p
              className={`rounded-lg px-4 py-3 text-sm font-medium ${
                esError
                  ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              }`}
              role={esError ? "alert" : "status"}
              aria-live="polite"
            >
              {mensaje}
            </p>
          )}
        </form>
      </section>

      {ticket && <TicketRecepcion ticket={ticket} onClose={cerrarTicket} />}
    </>
  );
}
