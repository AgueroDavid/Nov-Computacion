import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  actualizarEmpleado,
  crearEmpleado,
  type EmpleadoDTO,
  type RolEmpleadoDTO,
} from "../services/empleado.service";

interface ModalEmpleadoProps {
  modo: "crear" | "editar";
  empleado?: EmpleadoDTO;
  onClose: () => void;
  onSaved: (empleado: EmpleadoDTO) => void | Promise<void>;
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

export default function ModalEmpleado({
  modo,
  empleado,
  onClose,
  onSaved,
}: ModalEmpleadoProps) {
  const [nombre, setNombre] = useState(empleado?.nombre ?? "");
  const [apellido, setApellido] = useState(empleado?.apellido ?? "");
  const [rol, setRol] = useState<RolEmpleadoDTO>(empleado?.rol ?? "VENDEDOR");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!nombre.trim() || !apellido.trim()) {
      setError("El nombre y el apellido son obligatorios.");
      return;
    }

    setGuardando(true);
    try {
      if (modo === "crear") {
        const creado = await crearEmpleado({
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          rol,
        });
        await onSaved(creado);
      } else {
        const actualizado = await actualizarEmpleado(empleado!.idEmpleado, {
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          rol,
        });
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
    "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        aria-labelledby="modal-empleado-titulo"
        aria-modal="true"
        className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">
              {modo === "crear" ? "Personal" : empleado?.legajo}
            </p>
            <h2 id="modal-empleado-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              {modo === "crear" ? "Nuevo empleado" : "Editar empleado"}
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
              <label className="text-sm font-medium text-slate-700" htmlFor="empleado-nombre">
                Nombre
              </label>
              <input
                id="empleado-nombre"
                className={clasesInput}
                type="text"
                required
                maxLength={100}
                value={nombre}
                onChange={(event) => setNombre(event.currentTarget.value)}
                placeholder="Ej. Ana"
                disabled={guardando}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="empleado-apellido">
                Apellido
              </label>
              <input
                id="empleado-apellido"
                className={clasesInput}
                type="text"
                required
                maxLength={100}
                value={apellido}
                onChange={(event) => setApellido(event.currentTarget.value)}
                placeholder="Ej. García"
                disabled={guardando}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="empleado-rol">
              Rol
            </label>
            <select
              id="empleado-rol"
              className={clasesInput}
              required
              value={rol}
              onChange={(event) => setRol(event.currentTarget.value as RolEmpleadoDTO)}
              disabled={guardando}
            >
              <option value="VENDEDOR">Vendedor</option>
              <option value="TECNICO">Técnico</option>
            </select>
          </div>

          <p className="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
            {modo === "crear"
              ? "El legajo se genera automáticamente al registrar el empleado."
              : `Legajo ${empleado?.legajo}. El legajo no se puede modificar.`}
          </p>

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
                : modo === "crear" ? "Registrar empleado" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
