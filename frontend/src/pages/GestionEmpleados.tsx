import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import ModalEmpleado from "../components/ModalEmpleado";
import {
  eliminarEmpleado,
  listarEmpleados,
  type EmpleadoDTO,
} from "../services/empleado.service";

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

function etiquetaRol(rol: EmpleadoDTO["rol"]): string {
  return rol === "TECNICO" ? "Técnico" : "Vendedor";
}

export default function GestionEmpleados() {
  const [empleados, setEmpleados] = useState<EmpleadoDTO[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [empleadoEditar, setEmpleadoEditar] = useState<EmpleadoDTO | null>(null);
  const [empleadoEliminar, setEmpleadoEliminar] = useState<EmpleadoDTO | null>(null);
  const [errorEliminar, setErrorEliminar] = useState("");
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

  useEffect(() => {
    let activo = true;

    listarEmpleados()
      .then((lista) => {
        if (activo) setEmpleados(lista);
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

  const recargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      setEmpleados(await listarEmpleados());
    } catch (solicitudError) {
      setError(mensajeDeError(solicitudError));
    } finally {
      setCargando(false);
    }
  }, []);

  async function confirmarEliminacion() {
    if (!empleadoEliminar) return;

    setEliminandoId(empleadoEliminar.idEmpleado);
    setErrorEliminar("");
    try {
      await eliminarEmpleado(empleadoEliminar.idEmpleado);
      setMensaje(
        `Empleado ${empleadoEliminar.nombre} ${empleadoEliminar.apellido} dado de baja correctamente.`,
      );
      setEmpleadoEliminar(null);
      await recargar();
    } catch (solicitudError) {
      setErrorEliminar(mensajeDeError(solicitudError));
    } finally {
      setEliminandoId(null);
    }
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
              Gestión de Personal
            </h1>
            <p className="mt-2 text-slate-600">
              Administra vendedores y técnicos activos, sus legajos y roles.
            </p>
          </div>
          <button
            className="shrink-0 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200"
            type="button"
            onClick={() => setModalCrearAbierto(true)}
          >
            Nuevo Empleado
          </button>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Personal activo</h2>
              <p className="mt-1 text-sm text-slate-500">
                {empleados.length} {empleados.length === 1 ? "empleado registrado" : "empleados registrados"}
              </p>
            </div>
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
                  <th className="px-6 py-4">Legajo</th>
                  <th className="px-6 py-4">Nombre</th>
                  <th className="px-6 py-4">Apellido</th>
                  <th className="px-6 py-4">Rol</th>
                  <th className="px-6 py-4"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cargando && empleados.length === 0 ? (
                  <tr>
                    <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={5}>
                      Cargando personal…
                    </td>
                  </tr>
                ) : empleados.length === 0 ? (
                  <tr>
                    <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={5}>
                      No hay empleados activos registrados.
                    </td>
                  </tr>
                ) : (
                  empleados.map((empleado) => (
                    <tr className="align-middle" key={empleado.idEmpleado}>
                      <td className="whitespace-nowrap px-6 py-4 font-mono text-sm font-semibold text-slate-900">
                        {empleado.legajo}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800">
                        {empleado.nombre}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700">
                        {empleado.apellido}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          empleado.rol === "TECNICO"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {etiquetaRol(empleado.rol)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-900"
                          type="button"
                          onClick={() => setEmpleadoEditar(empleado)}
                        >
                          Editar
                        </button>
                        <button
                          aria-label={`Eliminar a ${empleado.nombre} ${empleado.apellido}`}
                          className="ml-2 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          onClick={() => {
                            setErrorEliminar("");
                            setEmpleadoEliminar(empleado);
                          }}
                          disabled={eliminandoId === empleado.idEmpleado}
                        >
                          {eliminandoId === empleado.idEmpleado ? "Eliminando…" : "Eliminar"}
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
        <ModalEmpleado
          modo="crear"
          onClose={() => setModalCrearAbierto(false)}
          onSaved={async (empleado) => {
            setMensaje(`Empleado ${empleado.nombreCompleto} registrado con legajo ${empleado.legajo}.`);
            await recargar();
          }}
        />
      )}

      {empleadoEditar !== null && (
        <ModalEmpleado
          modo="editar"
          empleado={empleadoEditar}
          onClose={() => setEmpleadoEditar(null)}
          onSaved={async (empleado) => {
            setMensaje(`Empleado ${empleado.nombreCompleto} actualizado correctamente.`);
            await recargar();
          }}
        />
      )}

      {empleadoEliminar !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && eliminandoId === null) {
              setEmpleadoEliminar(null);
            }
          }}
        >
          <section
            aria-labelledby="modal-eliminar-empleado-titulo"
            aria-modal="true"
            className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            role="dialog"
          >
            <p className="text-sm font-medium text-red-700">{empleadoEliminar.legajo}</p>
            <h2 id="modal-eliminar-empleado-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Dar de baja al empleado
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              {empleadoEliminar.nombre} {empleadoEliminar.apellido} dejará de aparecer
              en la lista de personal activo. Su historial de ventas y órdenes se conserva.
            </p>
            {errorEliminar && (
              <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {errorEliminar}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                type="button"
                onClick={() => setEmpleadoEliminar(null)}
                disabled={eliminandoId !== null}
              >
                Cancelar
              </button>
              <button
                className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={() => void confirmarEliminacion()}
                disabled={eliminandoId !== null}
              >
                {eliminandoId !== null ? "Eliminando…" : "Dar de baja"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
