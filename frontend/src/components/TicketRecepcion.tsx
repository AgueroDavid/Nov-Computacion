import { useEffect } from "react";

export interface ClienteTicketRecepcion {
  nombre: string;
  apellido: string;
  dni: string;
  direccion: string;
  telefono: string;
  codigoPostal: string;
}

export interface DatosTicketRecepcion {
  nroOrden: number;
  fecha: string;
  cliente: ClienteTicketRecepcion;
  equipo: string;
  modelo: string;
  fallaReportada: string;
  fechaAproxSalida?: string | null;
  idEmpleado: number;
  nombreEmpleado: string;
}

interface TicketRecepcionProps {
  ticket: DatosTicketRecepcion;
  onClose: () => void;
}

function CopiaOrden({
  ticket,
  tipo,
}: {
  ticket: DatosTicketRecepcion;
  tipo: "ORIGINAL · EQUIPO" | "DUPLICADO · CLIENTE";
}) {
  const fecha = new Date(ticket.fecha);
  const fechaAproxSalida = ticket.fechaAproxSalida
    ? new Date(ticket.fechaAproxSalida)
    : null;

  return (
    <section className="ticket-recepcion-copia py-5">
      <header className="text-center">
        <h2 className="text-lg font-bold uppercase tracking-wide">Nov@ Computación</h2>
        <p className="mt-1 text-xs">Orden de ingreso a Servicio Técnico</p>
        <p className="mt-2 border-y border-dashed border-black py-1 text-xs font-bold">{tipo}</p>
      </header>

      <div className="my-3 space-y-1 text-xs">
        <p className="flex justify-between gap-2"><span>N.º de orden</span><strong>#{ticket.nroOrden}</strong></p>
        <p className="flex justify-between gap-2">
          <span>Fecha de recepción</span>
          <span>{Number.isNaN(fecha.getTime()) ? "—" : fecha.toLocaleString("es-AR")}</span>
        </p>
        <p className="flex justify-between gap-2"><span>Técnico asignado</span><span>{ticket.nombreEmpleado}</span></p>
        {fechaAproxSalida && !Number.isNaN(fechaAproxSalida.getTime()) && (
          <p className="flex justify-between gap-2">
            <span>Salida aproximada</span>
            <span>{fechaAproxSalida.toLocaleDateString("es-AR")}</span>
          </p>
        )}
      </div>

      <div className="border-t border-dashed border-black pt-3">
        <h3 className="mb-2 text-xs font-bold uppercase">Datos del cliente</h3>
        <div className="space-y-1 text-xs">
          <p>{ticket.cliente.nombre} {ticket.cliente.apellido}</p>
          <p>DNI: {ticket.cliente.dni}</p>
          <p>Dirección: {ticket.cliente.direccion}</p>
          <p>Teléfono: {ticket.cliente.telefono}</p>
          <p>Código postal: {ticket.cliente.codigoPostal}</p>
        </div>
      </div>

      <div className="my-3 border-t border-dashed border-black pt-3">
        <h3 className="mb-2 text-xs font-bold uppercase">Equipo recibido</h3>
        <div className="space-y-1 text-xs">
          <p>Equipo: {ticket.equipo}</p>
          <p>Modelo: {ticket.modelo}</p>
          <p className="mt-2 font-bold">Falla reportada:</p>
          <p className="break-words">{ticket.fallaReportada}</p>
        </div>
      </div>

      <div className="mt-8 border-t border-black pt-2 text-center text-[10px]">
        Firma del cliente
      </div>
      <p className="mt-3 text-center text-[10px]">
        Conserve este comprobante para consultar el estado del servicio.
      </p>
    </section>
  );
}

export default function TicketRecepcion({ ticket, onClose }: TicketRecepcionProps) {
  useEffect(() => {
    const cerrarAlTerminar = () => onClose();
    const timer = window.setTimeout(() => window.print(), 250);
    window.addEventListener("afterprint", cerrarAlTerminar);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", cerrarAlTerminar);
    };
  }, [onClose]);

  return (
    <div className="ticket-recepcion-overlay fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <style>{`
        @media print {
          @page { margin: 8mm; }
          body * { visibility: hidden !important; }
          #ticket-recepcion-print, #ticket-recepcion-print * { visibility: visible !important; }
          #ticket-recepcion-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 76mm !important;
            max-width: 76mm !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            box-shadow: none !important;
          }
          .ticket-recepcion-overlay { position: static !important; display: block !important; padding: 0 !important; background: white !important; }
          .ticket-recepcion-copia + .ticket-recepcion-copia { border-top: 1px dashed black; }
          .ticket-recepcion-actions { display: none !important; }
        }
      `}</style>

      <article
        id="ticket-recepcion-print"
        className="w-full max-w-[360px] divide-y divide-dashed divide-slate-400 bg-white px-6 font-mono text-black shadow-2xl"
      >
        <CopiaOrden ticket={ticket} tipo="ORIGINAL · EQUIPO" />
        <CopiaOrden ticket={ticket} tipo="DUPLICADO · CLIENTE" />
        <footer className="ticket-recepcion-actions flex justify-center py-4 font-sans">
          <button
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            type="button"
            onClick={() => window.print()}
          >
            Imprimir copias
          </button>
          <button
            className="ml-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            type="button"
            onClick={onClose}
          >
            Cerrar
          </button>
        </footer>
      </article>
    </div>
  );
}
