import { jsPDF } from "jspdf";
import type { TicketOrdenDTO } from "../components/TicketImpresion";
import type { DatosTicketRecepcion } from "../components/TicketRecepcion";

const ANCHO_HOJA = 80;
const MARGEN_X = 4;
const MARGEN_TOP = 6;
const MARGEN_BOTTOM = 7;
const ANCHO_CONTENIDO = ANCHO_HOJA - MARGEN_X * 2;
const ALTO_MINIMO_HOJA = 85;

const formatoMonedaIntl = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const etiquetasMetodoPago: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA_CREDITO: "Tarjeta de crédito",
  TRANSFERENCIA: "Transferencia",
};

export type OrdenRecepcionPDFInput =
  | (DatosTicketRecepcion & { marca?: string | null; nroSerie?: string | null })
  | (TicketOrdenDTO & { marca?: string | null; nroSerie?: string | null });

interface DatosRecepcionNormalizados {
  nroOrden: number;
  fecha: string;
  fechaAproxSalida: string | null;
  nombreVendedor: string | null;
  nombreTecnico: string;
  clienteNombre: string;
  clienteDni: string | null;
  clienteDireccion: string | null;
  clienteTelefono: string | null;
  clienteCodigoPostal: string | null;
  clienteCorreo: string | null;
  equipo: string;
  marca: string | null;
  modelo: string;
  nroSerie: string | null;
  fallaReportada: string;
}

function sanitizarEspacios(texto: string): string {
  return texto.replace(/[\u00A0\u202F]/g, " ");
}

function formatearMoneda(valor: number): string {
  return sanitizarEspacios(formatoMonedaIntl.format(valor));
}

function formatearFechaHora(valor?: string | null): string {
  if (!valor) return "-";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "-";
  return sanitizarEspacios(fecha.toLocaleString("es-AR"));
}

function formatearFechaCorta(valor?: string | null): string {
  if (!valor) return "-";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "-";
  return sanitizarEspacios(fecha.toLocaleDateString("es-AR"));
}

function altoLinea(fontSize: number): number {
  return Number((fontSize * 0.44).toFixed(2));
}

function configurarFuente(doc: jsPDF, fontSize: number, bold = false): void {
  doc.setFont("courier", bold ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(0, 0, 0);
}

function dibujarLineaPunteada(doc: jsPDF, y: number): number {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(MARGEN_X, y, ANCHO_HOJA - MARGEN_X, y);
  doc.setLineDashPattern([], 0);
  return y + 3.2;
}

function dibujarLineaSolida(doc: jsPDF, y: number): number {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([], 0);
  doc.line(MARGEN_X, y, ANCHO_HOJA - MARGEN_X, y);
  return y + 3.2;
}

function escribirCentrado(
  doc: jsPDF,
  texto: string,
  y: number,
  fontSize: number,
  bold = false,
): number {
  configurarFuente(doc, fontSize, bold);
  const lineas = doc.splitTextToSize(sanitizarEspacios(texto), ANCHO_CONTENIDO) as string[];
  const salto = altoLinea(fontSize);
  let actualY = y;
  for (const linea of lineas) {
    doc.text(linea, ANCHO_HOJA / 2, actualY, { align: "center" });
    actualY += salto;
  }
  return actualY;
}

function escribirParrafo(
  doc: jsPDF,
  texto: string,
  y: number,
  fontSize: number,
  bold = false,
): number {
  configurarFuente(doc, fontSize, bold);
  const lineas = doc.splitTextToSize(sanitizarEspacios(texto), ANCHO_CONTENIDO) as string[];
  const salto = altoLinea(fontSize);
  let actualY = y;
  for (const linea of lineas) {
    doc.text(linea, MARGEN_X, actualY);
    actualY += salto;
  }
  return actualY;
}

function escribirPar(
  doc: jsPDF,
  etiqueta: string,
  valor: string,
  y: number,
  fontSize: number,
  opciones?: { boldEtiqueta?: boolean; boldValor?: boolean },
): number {
  const etiquetaLimpia = sanitizarEspacios(etiqueta);
  const valorLimpio = sanitizarEspacios(valor);
  const boldEtiqueta = opciones?.boldEtiqueta ?? false;
  const boldValor = opciones?.boldValor ?? false;
  const salto = altoLinea(fontSize);

  configurarFuente(doc, fontSize, boldEtiqueta);
  const anchoEtiqueta = doc.getTextWidth(etiquetaLimpia);

  configurarFuente(doc, fontSize, boldValor);
  const anchoValor = doc.getTextWidth(valorLimpio);

  if (anchoEtiqueta + anchoValor + 2 <= ANCHO_CONTENIDO) {
    configurarFuente(doc, fontSize, boldEtiqueta);
    doc.text(etiquetaLimpia, MARGEN_X, y);
    configurarFuente(doc, fontSize, boldValor);
    doc.text(valorLimpio, ANCHO_HOJA - MARGEN_X, y, { align: "right" });
    return y + salto;
  }

  const anchoDisponibleDerecha = ANCHO_CONTENIDO - anchoEtiqueta - 2;
  if (anchoDisponibleDerecha >= 30) {
    configurarFuente(doc, fontSize, boldEtiqueta);
    doc.text(etiquetaLimpia, MARGEN_X, y);
    configurarFuente(doc, fontSize, boldValor);
    const lineasValor = doc.splitTextToSize(valorLimpio, anchoDisponibleDerecha) as string[];
    let actualY = y;
    for (const linea of lineasValor) {
      doc.text(linea, ANCHO_HOJA - MARGEN_X, actualY, { align: "right" });
      actualY += salto;
    }
    return actualY;
  }

  let actualY = escribirParrafo(doc, etiquetaLimpia, y, fontSize, boldEtiqueta);
  actualY = escribirParrafo(doc, valorLimpio, actualY, fontSize, boldValor);
  return actualY;
}

function generarYDescargarPDF(
  nombreArchivo: string,
  dibujar: (doc: jsPDF) => number,
): void {
  const docMedicion = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [ANCHO_HOJA, 1200],
  });
  const altoCalculado = Math.max(ALTO_MINIMO_HOJA, Math.ceil(dibujar(docMedicion) + MARGEN_BOTTOM));

  const docFinal = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [ANCHO_HOJA, altoCalculado],
  });
  dibujar(docFinal);
  docFinal.save(nombreArchivo);
}

function normalizarDatosRecepcion(orden: OrdenRecepcionPDFInput): DatosRecepcionNormalizados {
  if ("cliente" in orden) {
    return {
      nroOrden: orden.nroOrden,
      fecha: orden.fecha,
      fechaAproxSalida: orden.fechaAproxSalida ?? null,
      nombreVendedor: orden.nombreVendedor ?? null,
      nombreTecnico: orden.nombreEmpleado,
      clienteNombre: `${orden.cliente.nombre} ${orden.cliente.apellido}`.trim(),
      clienteDni: orden.cliente.dni || null,
      clienteDireccion: orden.cliente.direccion || null,
      clienteTelefono: orden.cliente.telefono || null,
      clienteCodigoPostal: orden.cliente.codigoPostal || null,
      clienteCorreo: orden.cliente.correo ?? null,
      equipo: orden.equipo,
      marca: orden.marca ?? null,
      modelo: orden.modelo,
      nroSerie: orden.nroSerie ?? null,
      fallaReportada: orden.fallaReportada,
    };
  }

  return {
    nroOrden: orden.nroOrden,
    fecha: orden.fechaCreacion,
    fechaAproxSalida: orden.fechaAproxSalida ?? null,
    nombreVendedor: orden.nombreVendedorRegistro ?? null,
    nombreTecnico: orden.nombreTecnico,
    clienteNombre: orden.nombreCliente ?? `Cliente #${orden.idCliente}`,
    clienteDni: orden.dniCliente ?? null,
    clienteDireccion: null,
    clienteTelefono: orden.telefonoCliente ?? null,
    clienteCodigoPostal: null,
    clienteCorreo: orden.correoCliente ?? null,
    equipo: orden.equipo,
    marca: orden.marca ?? null,
    modelo: orden.modelo,
    nroSerie: orden.nroSerie ?? null,
    fallaReportada: orden.fallaReportada,
  };
}

export function descargarComprobanteRecepcionPDF(orden: OrdenRecepcionPDFInput): void {
  const datos = normalizarDatosRecepcion(orden);

  generarYDescargarPDF(`comprobante-recepcion-orden-${datos.nroOrden}.pdf`, (doc) => {
    let y = MARGEN_TOP;

    y = escribirCentrado(doc, "NOV@ COMPUTACIÓN", y, 12, true);
    y = escribirCentrado(doc, "Orden de ingreso a Servicio Técnico", y + 0.5, 8);
    y += 1.5;
    y = dibujarLineaPunteada(doc, y);
    y = escribirCentrado(doc, "COMPROBANTE DE RECEPCIÓN", y, 8.5, true);
    y = dibujarLineaPunteada(doc, y + 0.5);

    y = escribirPar(doc, "N.° de orden:", `#${datos.nroOrden}`, y, 8, { boldValor: true });
    y = escribirPar(doc, "Fecha recepción:", formatearFechaHora(datos.fecha), y, 8);
    if (datos.nombreVendedor) {
      y = escribirPar(doc, "Recibido por:", datos.nombreVendedor, y, 8);
    }
    y = escribirPar(doc, "Técnico asignado:", datos.nombreTecnico, y, 8);
    if (datos.fechaAproxSalida && formatearFechaCorta(datos.fechaAproxSalida) !== "-") {
      y = escribirPar(doc, "Salida aprox.:", formatearFechaCorta(datos.fechaAproxSalida), y, 8);
    }

    y += 1;
    y = dibujarLineaPunteada(doc, y);
    y = escribirParrafo(doc, "DATOS DEL CLIENTE", y, 8, true);
    y += 0.5;
    y = escribirParrafo(doc, datos.clienteNombre, y, 8);
    if (datos.clienteDni) {
      y = escribirParrafo(doc, `DNI: ${datos.clienteDni}`, y, 8);
    }
    if (datos.clienteDireccion) {
      y = escribirParrafo(doc, `Dirección: ${datos.clienteDireccion}`, y, 8);
    }
    if (datos.clienteTelefono) {
      y = escribirParrafo(doc, `Teléfono: ${datos.clienteTelefono}`, y, 8);
    }
    if (datos.clienteCodigoPostal) {
      y = escribirParrafo(doc, `Código postal: ${datos.clienteCodigoPostal}`, y, 8);
    }
    if (datos.clienteCorreo) {
      y = escribirParrafo(doc, `Correo: ${datos.clienteCorreo}`, y, 8);
    }

    y += 1;
    y = dibujarLineaPunteada(doc, y);
    y = escribirParrafo(doc, "EQUIPO RECIBIDO", y, 8, true);
    y += 0.5;
    y = escribirParrafo(doc, `Equipo: ${datos.equipo}`, y, 8);
    if (datos.marca) {
      y = escribirParrafo(doc, `Marca: ${datos.marca}`, y, 8);
    }
    y = escribirParrafo(doc, `Modelo: ${datos.modelo}`, y, 8);
    if (datos.nroSerie) {
      y = escribirParrafo(doc, `N.° de serie: ${datos.nroSerie}`, y, 8);
    }
    y += 1;
    y = escribirParrafo(doc, "Falla reportada:", y, 8, true);
    y = escribirParrafo(doc, datos.fallaReportada, y, 8);

    y += 9;
    y = dibujarLineaSolida(doc, y);
    y = escribirCentrado(doc, "Firma del cliente", y - 0.5, 7.5);
    y += 1.5;
    y = escribirCentrado(
      doc,
      "Conserve este comprobante para consultar el estado del servicio y retirar su equipo.",
      y,
      7,
    );

    return y;
  });
}

export function descargarTicketEntregaPDF(orden: TicketOrdenDTO): void {
  generarYDescargarPDF(`ticket-entrega-orden-${orden.nroOrden}.pdf`, (doc) => {
    let y = MARGEN_TOP;

    y = escribirCentrado(doc, "NOV@ COMPUTACIÓN", y, 12, true);
    y = escribirCentrado(doc, "Servicio Técnico", y + 0.5, 8);
    y = escribirCentrado(doc, "Comprobante de reparación", y, 8);
    y += 1.5;
    y = dibujarLineaPunteada(doc, y);

    const etiquetaCliente = `${orden.nombreCliente ?? `#${orden.idCliente}`}${
      orden.dniCliente ? ` (DNI ${orden.dniCliente})` : ""
    }`;

    y = escribirPar(doc, "Orden:", `#${orden.nroOrden}`, y, 8, { boldValor: true });
    y = escribirPar(doc, "Fecha:", formatearFechaHora(orden.fechaCreacion), y, 8);
    if (orden.fechaAproxSalida && formatearFechaCorta(orden.fechaAproxSalida) !== "-") {
      y = escribirPar(doc, "Salida aprox.:", formatearFechaCorta(orden.fechaAproxSalida), y, 8);
    }
    if (orden.fechaEntrega && formatearFechaHora(orden.fechaEntrega) !== "-") {
      y = escribirPar(doc, "Fecha de retiro:", formatearFechaHora(orden.fechaEntrega), y, 8);
    }
    y = escribirPar(doc, "Cliente:", etiquetaCliente, y, 8);
    if (orden.telefonoCliente) {
      y = escribirPar(doc, "Teléfono:", orden.telefonoCliente, y, 8);
    }
    y = escribirPar(doc, "Técnico:", orden.nombreTecnico, y, 8);
    y = escribirPar(doc, "Equipo:", orden.equipo, y, 8);
    y = escribirPar(doc, "Modelo:", orden.modelo, y, 8);
    y = escribirPar(doc, "Estado:", orden.estado.replaceAll("_", " "), y, 8, { boldValor: true });

    y += 1;
    y = dibujarLineaPunteada(doc, y);
    y = escribirParrafo(doc, "FALLA REPORTADA", y, 8, true);
    y = escribirParrafo(doc, orden.fallaReportada, y, 8);

    if (orden.diagnostico) {
      y += 1.5;
      y = escribirParrafo(doc, "DIAGNÓSTICO", y, 8, true);
      y = escribirParrafo(doc, orden.diagnostico, y, 8);
    }

    if (orden.presupuesto !== null && orden.presupuesto !== undefined) {
      y += 1;
      y = escribirPar(doc, "PRESUPUESTO", formatearMoneda(orden.presupuesto), y, 8, {
        boldEtiqueta: true,
      });
    }

    y += 1;
    y = dibujarLineaPunteada(doc, y);
    y = escribirPar(doc, "Detalle", "Importe", y, 8, {
      boldEtiqueta: true,
      boldValor: true,
    });
    y = dibujarLineaSolida(doc, y - 0.5);

    const repuestos = Array.isArray(orden.repuestos) ? orden.repuestos : [];
    if (repuestos.length === 0) {
      y = escribirCentrado(doc, "Sin repuestos utilizados", y, 8);
    } else {
      for (const repuesto of repuestos) {
        const importeTexto = formatearMoneda(repuesto.subtotal);
        configurarFuente(doc, 8, false);
        const anchoImporte = doc.getTextWidth(importeTexto);
        const anchoNombre = Math.max(24, ANCHO_CONTENIDO - anchoImporte - 2);
        const lineasNombre = doc.splitTextToSize(
          sanitizarEspacios(repuesto.nombreProducto),
          anchoNombre,
        ) as string[];
        const saltoNombre = altoLinea(8);

        doc.text(lineasNombre[0] ?? "", MARGEN_X, y);
        doc.text(importeTexto, ANCHO_HOJA - MARGEN_X, y, { align: "right" });
        y += saltoNombre;

        for (let indice = 1; indice < lineasNombre.length; indice += 1) {
          doc.text(lineasNombre[indice], MARGEN_X, y);
          y += saltoNombre;
        }

        const detalleRepuesto = `${repuesto.codigoProducto} · ${repuesto.cantidad} x ${formatearMoneda(
          repuesto.precioUnitario,
        )}`;
        y = escribirParrafo(doc, detalleRepuesto, y, 7);
        y += 1;
      }
    }

    y += 0.5;
    y = dibujarLineaPunteada(doc, y);
    y = escribirPar(doc, "Mano de obra", formatearMoneda(orden.costoManoObra), y, 8);
    y += 0.5;
    y = escribirPar(doc, "TOTAL", formatearMoneda(orden.costoTotal), y, 9.5, {
      boldEtiqueta: true,
      boldValor: true,
    });

    if (orden.metodoPagoEntrega) {
      y += 0.5;
      y = escribirPar(
        doc,
        "Método de pago",
        etiquetasMetodoPago[orden.metodoPagoEntrega] ?? orden.metodoPagoEntrega,
        y,
        8,
      );
    }
    if (orden.nombreVendedorEntrega) {
      y = escribirPar(doc, "Atendido por", orden.nombreVendedorEntrega, y, 8);
    }
    if (orden.nroTicketVenta) {
      y = escribirPar(doc, "Ticket venta", `#${orden.nroTicketVenta}`, y, 8);
    }

    if (orden.metodoPagoEntrega === "TARJETA_CREDITO") {
      y += 10;
      y = dibujarLineaPunteada(doc, y);
      y = escribirCentrado(doc, "FIRMA DEL CLIENTE", y - 0.5, 7);
    }

    y += 1.5;
    y = dibujarLineaPunteada(doc, y);
    y = escribirCentrado(doc, "Gracias por confiar en Nov@ Computación", y, 7.5);

    return y;
  });
}
