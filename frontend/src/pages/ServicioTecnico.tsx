import { useEffect, useState } from "react";
import FormularioRecepcion from "../components/FormularioRecepcion";
import ModalNuevoCliente from "../components/ModalNuevoCliente";
import PanelOrdenes from "../components/PanelOrdenes";

export default function ServicioTecnico() {
  const [modalClienteAbierto, setModalClienteAbierto] = useState(false);
  const [mensajeCliente, setMensajeCliente] = useState("");
  const [refreshOrdenes, setRefreshOrdenes] = useState(0);

  useEffect(() => {
    if (!mensajeCliente) return;
    const timer = window.setTimeout(() => setMensajeCliente(""), 4000);
    return () => window.clearTimeout(timer);
  }, [mensajeCliente]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Nov@ Computación
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Módulo de Servicio Técnico
          </h1>
          <p className="mt-2 text-slate-600">
            Registra la recepción de equipos para su diagnóstico y reparación.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-8">
            <PanelOrdenes refreshKey={refreshOrdenes} />
          </div>

          <aside className="xl:sticky xl:top-4 xl:col-span-4">
            <FormularioRecepcion
              onNuevoCliente={() => setModalClienteAbierto(true)}
              onOrdenCreada={() => setRefreshOrdenes((actual) => actual + 1)}
            />
          </aside>
        </div>
      </div>

      {mensajeCliente && (
        <div
          className="fixed right-8 top-24 z-50 flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 shadow-lg"
          role="status"
        >
          <span>{mensajeCliente}</span>
          <button
            aria-label="Cerrar notificación"
            className="rounded px-1.5 text-base leading-none text-emerald-700/80 hover:bg-emerald-100"
            type="button"
            onClick={() => setMensajeCliente("")}
          >
            ×
          </button>
        </div>
      )}

      {modalClienteAbierto && (
        <ModalNuevoCliente
          onClose={() => setModalClienteAbierto(false)}
          onCreated={() => {
            setMensajeCliente("Cliente registrado correctamente.");
          }}
        />
      )}
    </main>
  );
}
