import { useEffect, useRef } from "react";
import { descargarTicketEntregaPDF } from "../utils/pdfComprobante";

export interface RepuestoTicketDTO {
  codigoProducto: string;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface TicketOrdenDTO {
  nroOrden: number;
  idCliente: number;
  nombreCliente?: string | null;
  dniCliente?: string | null;
  telefonoCliente?: string | null;
  correoCliente?: string | null;
  idTecnico: number;
  nombreTecnico: string;
  equipo: string;
  modelo: string;
  fallaReportada: string;
  estado: string;
  costoTotal: number;
  costoManoObra: number;
  fechaCreacion: string;
  fechaAproxSalida?: string | null;
  diagnostico?: string | null;
  presupuesto?: number | null;
  fechaEntrega?: string | null;
  metodoPagoEntrega?: string | null;
  nroTicketVenta?: number | null;
  idVendedorRegistro?: number | null;
  nombreVendedorRegistro?: string | null;
  idVendedorEntrega?: number | null;
  nombreVendedorEntrega?: string | null;
  repuestos: RepuestoTicketDTO[];
}

interface TicketImpresionProps {
  orden: TicketOrdenDTO;
  onClose: () => void;
}

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

const etiquetasMetodoPago: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA_CREDITO: "Tarjeta de crédito",
  TRANSFERENCIA: "Transferencia",
};

export default function TicketImpresion({ orden, onClose }: TicketImpresionProps) {
  const impresionIniciada = useRef(false);

  useEffect(() => {
    if (impresionIniciada.current) return;
    impresionIniciada.current = true;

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

  const fecha = new Date(orden.fechaCreacion);
  const fechaAproxSalida = orden.fechaAproxSalida ? new Date(orden.fechaAproxSalida) : null;
  const fechaEntrega = orden.fechaEntrega ? new Date(orden.fechaEntrega) : null;

  return (
    <div
      className="ticket-overlay fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      role="presentation"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 2mm; }
          body * { visibility: hidden !important; }
          #ticket-print-area, #ticket-print-area * { visibility: visible !important; }
          #ticket-print-area {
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
          .ticket-overlay { position: static !important; display: block !important; padding: 0 !important; background: white !important; }
          .ticket-actions { display: none !important; }
        }
      `}</style>

      <article
        id="ticket-print-area"
        className="relative w-full max-w-[340px] rounded-sm bg-white p-6 font-mono text-sm text-black shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          aria-label="Cerrar comprobante"
          className="ticket-actions absolute right-2 top-2 rounded-md p-1 font-sans text-lg leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          type="button"
          onClick={onClose}
        >
          ×
        </button>
        <header className="text-center">
          <h2 className="text-lg font-bold uppercase tracking-wide">Nov@ Computación</h2>
          <p className="mt-1 text-xs">Servicio Técnico</p>
          <p className="text-xs">Comprobante de reparación</p>
        </header>

        <div className="my-4 border-t border-dashed border-black" />

        <dl className="space-y-1 text-xs">
          <div className="flex justify-between gap-3">
            <dt>Orden:</dt>
            <dd>#{orden.nroOrden}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Fecha:</dt>
            <dd>{Number.isNaN(fecha.getTime()) ? "—" : fecha.toLocaleString("es-AR")}</dd>
          </div>
          {fechaAproxSalida && !Number.isNaN(fechaAproxSalida.getTime()) && (
            <div className="flex justify-between gap-3">
              <dt>Salida aprox.:</dt>
              <dd>{fechaAproxSalida.toLocaleDateString("es-AR")}</dd>
            </div>
          )}
          {fechaEntrega && !Number.isNaN(fechaEntrega.getTime()) && (
            <div className="flex justify-between gap-3">
              <dt>Fecha de retiro:</dt>
              <dd>{fechaEntrega.toLocaleString("es-AR")}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt>Cliente:</dt>
            <dd className="text-right">
              {orden.nombreCliente ?? `#${orden.idCliente}`}
              {orden.dniCliente ? ` (DNI ${orden.dniCliente})` : ""}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Equipo:</dt>
            <dd>{orden.equipo}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Modelo:</dt>
            <dd>{orden.modelo}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Estado:</dt>
            <dd>{orden.estado.replaceAll("_", " ")}</dd>
          </div>
        </dl>

        <div className="my-4 border-t border-dashed border-black" />
        <p className="text-xs font-bold uppercase">Falla reportada</p>
        <p className="mt-1 break-words text-xs">{orden.fallaReportada}</p>
        {orden.diagnostico && (
          <>
            <p className="mt-3 text-xs font-bold uppercase">Diagnóstico</p>
            <p className="mt-1 break-words text-xs">{orden.diagnostico}</p>
          </>
        )}
        {orden.presupuesto !== null && orden.presupuesto !== undefined && (
          <div className="mt-2 flex justify-between gap-3 text-xs">
            <span className="font-bold uppercase">Presupuesto</span>
            <span>{formatoMoneda.format(orden.presupuesto)}</span>
          </div>
        )}

        <div className="my-4 border-t border-dashed border-black" />
        <div className="flex justify-between gap-2 text-xs font-bold">
          <span>Detalle</span>
          <span>Importe</span>
        </div>
        <div className="my-2 border-t border-black" />

        <div className="space-y-3 text-xs">
          {orden.repuestos.map((repuesto, indice) => (
            <div key={`${repuesto.codigoProducto}-${indice}`}>
              <div className="flex justify-between gap-3">
                <span className="break-words">{repuesto.nombreProducto}</span>
                <span className="whitespace-nowrap">{formatoMoneda.format(repuesto.subtotal)}</span>
              </div>
              <p className="text-[10px]">
                {repuesto.codigoProducto} · {repuesto.cantidad} × {formatoMoneda.format(repuesto.precioUnitario)}
              </p>
            </div>
          ))}
          {orden.repuestos.length === 0 && (
            <p className="text-center text-xs">Sin repuestos utilizados</p>
          )}
        </div>

        <div className="my-3 border-t border-dashed border-black" />
        <div className="flex justify-between gap-3 text-xs">
          <span>Mano de obra</span>
          <span>{formatoMoneda.format(orden.costoManoObra)}</span>
        </div>
        <div className="mt-2 flex justify-between gap-3 text-sm font-bold">
          <span>TOTAL</span>
          <span>{formatoMoneda.format(orden.costoTotal)}</span>
        </div>
        {orden.metodoPagoEntrega && (
          <div className="mt-2 flex justify-between gap-3 text-xs">
            <span>Método de pago</span>
            <span>
              {etiquetasMetodoPago[orden.metodoPagoEntrega] ?? orden.metodoPagoEntrega}
            </span>
          </div>
        )}
        {orden.nombreVendedorEntrega && (
          <div className="mt-1 flex justify-between gap-3 text-xs">
            <span>Atendido por</span>
            <span>{orden.nombreVendedorEntrega}</span>
          </div>
        )}

        {orden.metodoPagoEntrega === "TARJETA_CREDITO" && (
          <>
            <div className="mt-10 border-t border-dotted border-black" />
            <p className="mt-1 text-center text-[10px] uppercase">Firma del cliente</p>
          </>
        )}

        <div className="my-4 border-t border-dashed border-black" />
        <p className="text-center text-xs">Gracias por confiar en Nov@ Computación</p>

        <footer className="ticket-actions mt-5 flex flex-wrap justify-center gap-2">
          <button
            className="rounded-md bg-slate-800 px-4 py-2 font-sans text-xs font-semibold text-white hover:bg-slate-900"
            type="button"
            onClick={() => window.print()}
          >
            Imprimir nuevamente
          </button>
          <button
            className="print:hidden rounded-md border border-blue-200 bg-blue-50 px-4 py-2 font-sans text-xs font-semibold text-blue-800 transition hover:bg-blue-100"
            type="button"
            onClick={() => descargarTicketEntregaPDF(orden)}
          >
            Descargar PDF
          </button>
          <button
            className="rounded-md border border-slate-300 px-4 py-2 font-sans text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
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
