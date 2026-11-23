import { useState, type FormEvent } from "react";
import axios from "axios";

interface DatosClienteDTO {
  nombre: string;
  apellido: string;
  dni: string;
  direccion: string;
  telefono: string;
  codigoPostal: string;
  correo: string;
}

interface ClienteCreadoDTO extends Omit<DatosClienteDTO, "correo"> {
  idCliente: number;
  correo?: string | null;
}

interface RespuestaError {
  error?: string;
  message?: string;
}

interface ModalNuevoClienteProps {
  onClose: () => void;
  onCreated?: (cliente: ClienteCreadoDTO) => void;
}

const CAMPOS: {
  key: keyof DatosClienteDTO;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}[] = [
  { key: "nombre", label: "Nombre", required: true },
  { key: "apellido", label: "Apellido", required: true },
  { key: "dni", label: "DNI", required: true },
  { key: "direccion", label: "Dirección", required: true },
  { key: "telefono", label: "Teléfono", type: "tel", required: true },
  { key: "codigoPostal", label: "Código Postal", required: true },
  {
    key: "correo",
    label: "Correo electrónico (opcional)",
    type: "email",
    required: false,
    placeholder: "cliente@ejemplo.com",
  },
];

export default function ModalNuevoCliente({ onClose, onCreated }: ModalNuevoClienteProps) {
  const [datos, setDatos] = useState<DatosClienteDTO>({
    nombre: "",
    apellido: "",
    dni: "",
    direccion: "",
    telefono: "",
    codigoPostal: "",
    correo: "",
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setGuardando(true);

    try {
      const payload = {
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        dni: datos.dni.trim(),
        direccion: datos.direccion.trim(),
        telefono: datos.telefono.trim(),
        codigoPostal: datos.codigoPostal.trim(),
        correo: datos.correo.trim() || null,
      };
      const respuesta = await axios.post<ClienteCreadoDTO>(
        "http://localhost:3000/api/clientes",
        payload,
      );
      if (respuesta.status !== 201 && respuesta.status !== 200) {
        throw new Error("El servidor no pudo registrar el cliente.");
      }

      onCreated?.(respuesta.data);
      onClose();
    } catch (solicitudError) {
      const mensaje = axios.isAxiosError<RespuestaError>(solicitudError)
        ? solicitudError.response?.data?.error ?? solicitudError.response?.data?.message
        : solicitudError instanceof Error
          ? solicitudError.message
          : undefined;
      setError(mensaje ?? "No se pudo registrar el cliente.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nuevo-cliente-titulo"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-700">Servicio técnico</p>
            <h2 id="nuevo-cliente-titulo" className="mt-1 text-xl font-semibold text-slate-900">
              Registrar nuevo cliente
            </h2>
          </div>
          <button
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
            type="button"
            aria-label="Cerrar ventana"
            onClick={onClose}
            disabled={guardando}
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </header>

        <form className="space-y-5 p-6" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            {CAMPOS.map(({ key, label, type = "text", required = true, placeholder }) => (
              <div key={key} className={key === "correo" ? "sm:col-span-2" : undefined}>
                <label className="text-sm font-medium text-slate-700" htmlFor={`cliente-${key}`}>
                  {label}
                </label>
                <input
                  id={`cliente-${key}`}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  type={type}
                  required={required}
                  placeholder={placeholder}
                  value={datos[key]}
                  onChange={(event) => {
                    const valor = event.currentTarget.value;
                    setDatos((actuales) => ({
                      ...actuales,
                      [key]: valor,
                    }));
                  }}
                  disabled={guardando}
                />
              </div>
            ))}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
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
              {guardando ? "Guardando…" : "Guardar cliente"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
