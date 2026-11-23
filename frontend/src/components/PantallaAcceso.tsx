import { useState, type FormEvent } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

interface ApiErrorDTO {
  error?: string;
  message?: string;
}

function obtenerMensajeError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorDTO>(error)) {
    return (
      error.response?.data?.error ??
      error.response?.data?.message ??
      "No se pudo verificar el legajo contra el servidor. Comprobá que el backend esté en ejecución."
    );
  }
  return error instanceof Error ? error.message : "No se pudo iniciar sesión.";
}

export default function PantallaAcceso() {
  const { iniciarSesionPorLegajo } = useAuth();
  const [legajo, setLegajo] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setVerificando(true);
    try {
      await iniciarSesionPorLegajo(legajo);
    } catch (solicitudError) {
      setError(obtenerMensajeError(solicitudError));
    } finally {
      setVerificando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/70 sm:p-8">
        <header className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-blue-700">
            Nov@ Computación
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Identificación de operador
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Ingresá tu legajo de personal activo para comenzar a operar en el sistema.
          </p>
        </header>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="legajo-operador">
              Legajo
            </label>
            <input
              id="legajo-operador"
              autoComplete="off"
              autoFocus
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase tracking-wide text-slate-900 shadow-sm outline-none transition placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              placeholder="Ej. LEG-0001"
              required
              type="text"
              value={legajo}
              onChange={(event) => {
                setLegajo(event.currentTarget.value);
                if (error) setError("");
              }}
              disabled={verificando}
            />
            <p className="mt-1.5 text-xs text-slate-500">
              No distingue mayúsculas, minúsculas ni espacios adicionales.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <button
            className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={verificando || !legajo.trim()}
          >
            {verificando ? "Verificando legajo…" : "Ingresar"}
          </button>
        </form>
      </section>
    </main>
  );
}
