import { useEffect } from "react";

export interface LineaTicketVenta {
  codigoProducto: string;
  codigoBarras: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DatosTicketVenta {
  nroTicket: number;
  subtotal: number;
  descuento: number;
  interes: number;
  total: number;
  fecha: string;
  metodoPago: string;
  detalles: LineaTicketVenta[];
}

interface TicketVentaProps {
  ticket: DatosTicketVenta;
  onClose: () => void;
}

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

export default function TicketVenta({ ticket, onClose }: TicketVentaProps) {
  useEffect(() => {
    const cerrarAlTerminar = () => onClose();
    const timer = window.setTimeout(() => window.print(), 250);
    window.addEventListener("afterprint", cerrarAlTerminar);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", cerrarAlTerminar);
    };
  }, [onClose]);

  useEffect(() => {
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [onClose]);

  const fecha = new Date(ticket.fecha);

  return (
    <div
      className="ticket-venta-overlay fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      role="presentation"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 2mm; }
          body * { visibility: hidden !important; }
          #ticket-venta-print, #ticket-venta-print * { visibility: visible !important; }
          #ticket-venta-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 72mm !important;
            max-width: 72mm !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 0 2mm !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }
          .ticket-venta-overlay { position: static !important; display: block !important; padding: 0 !important; background: white !important; }
          .ticket-venta-actions { display: none !important; }
        }
      `}</style>

      <article
        id="ticket-venta-print"
        className="relative w-full max-w-[340px] rounded-sm bg-white p-6 font-mono text-sm text-black shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          aria-label="Cerrar comprobante"
          className="ticket-venta-actions absolute right-2 top-2 rounded-md p-1 font-sans text-lg leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          type="button"
          onClick={onClose}
        >
          ×
        </button>
        <header className="text-center">
          <h2 className="text-lg font-bold uppercase tracking-wide">Nov@ Computación</h2>
          <p className="mt-1 text-xs">Comprobante de venta</p>
        </header>

        <div className="my-4 border-t border-dashed border-black" />
        <div className="space-y-1 text-xs">
          <div className="flex justify-between gap-3">
            <span>Ticket</span>
            <span>#{ticket.nroTicket}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Fecha</span>
            <span>{Number.isNaN(fecha.getTime()) ? "—" : fecha.toLocaleString("es-AR")}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Pago</span>
            <span>{ticket.metodoPago.replaceAll("_", " ")}</span>
          </div>
        </div>

        <div className="my-4 border-t border-dashed border-black" />
        <div className="space-y-3 text-xs">
          {ticket.detalles.map((detalle, indice) => (
            <div key={`${detalle.codigoProducto}-${indice}`}>
              <div className="flex justify-between gap-3">
                <span className="break-words">{detalle.nombre}</span>
                <span className="whitespace-nowrap">
                  {formatoMoneda.format(detalle.precioUnitario * detalle.cantidad)}
                </span>
              </div>
              <p className="text-[10px]">
                {detalle.codigoBarras} · {detalle.cantidad} × {formatoMoneda.format(detalle.precioUnitario)}
              </p>
            </div>
          ))}
        </div>

        <div className="my-4 border-t border-dashed border-black" />
        <div className="space-y-1 text-xs">
          <div className="flex justify-between gap-3">
            <span>Subtotal</span>
            <span>{formatoMoneda.format(ticket.subtotal)}</span>
          </div>
          {ticket.descuento > 0 && (
            <div className="flex justify-between gap-3">
              <span>Descuento</span>
              <span>− {formatoMoneda.format(ticket.descuento)}</span>
            </div>
          )}
          {ticket.interes > 0 && (
            <div className="flex justify-between gap-3">
              <span>Interés</span>
              <span>{formatoMoneda.format(ticket.interes)}</span>
            </div>
          )}
        </div>
        <div className="my-3 border-t border-dashed border-black" />
        <div className="flex justify-between gap-3 text-sm font-bold">
          <span>TOTAL</span>
          <span>{formatoMoneda.format(ticket.total)}</span>
        </div>
        {ticket.metodoPago === "TARJETA_CREDITO" && (
          <div className="mt-8 text-center text-xs">
            <div className="border-b border-dotted border-black" />
            <p className="mt-1">Firma del cliente</p>
            <p className="mt-3">Aclaración: ____________________</p>
          </div>
        )}
        <div className="my-4 border-t border-dashed border-black" />
        <p className="text-center text-xs">Gracias por su compra</p>

        <footer className="ticket-venta-actions mt-5 flex justify-center gap-3 font-sans">
          <button
            className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            type="button"
            onClick={() => window.print()}
          >
            Imprimir
          </button>
          <button
            className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
