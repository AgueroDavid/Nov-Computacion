export const ZONA_HORARIA_ARGENTINA = "America/Argentina/Tucuman";

const FORMATO_FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMATO_MES_ISO = /^(\d{4})-(\d{2})$/;

/** Devuelve la fecha calendario YYYY-MM-DD correspondiente al horario de Argentina (UTC-3). */
export function obtenerFechaHoyArgentina(referencia: Date = new Date()): string {
  if (Number.isNaN(referencia.getTime())) {
    throw new RangeError("La fecha de referencia no es válida.");
  }

  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_HORARIA_ARGENTINA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referencia);

  const anio = partes.find((parte) => parte.type === "year")?.value;
  const mes = partes.find((parte) => parte.type === "month")?.value;
  const dia = partes.find((parte) => parte.type === "day")?.value;

  if (!anio || !mes || !dia) {
    throw new Error("No se pudo calcular la fecha actual en horario de Argentina.");
  }

  return `${anio}-${mes}-${dia}`;
}

/** Valida que una cadena represente una fecha calendario real con formato YYYY-MM-DD. */
export function validarFechaIso(fecha: string): string {
  const normalizada = fecha.trim();
  const coincidencia = FORMATO_FECHA_ISO.exec(normalizada);
  if (!coincidencia) {
    throw new RangeError("La fecha debe tener formato YYYY-MM-DD.");
  }

  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const verificacion = new Date(Date.UTC(anio, mes - 1, dia));

  if (
    verificacion.getUTCFullYear() !== anio ||
    verificacion.getUTCMonth() + 1 !== mes ||
    verificacion.getUTCDate() !== dia
  ) {
    throw new RangeError(`La fecha ${normalizada} no es una fecha válida.`);
  }

  return normalizada;
}

/** Resuelve la fecha solicitada o usa el día actual de Argentina si se omite. */
export function resolverFechaArgentina(
  fecha?: string,
  referencia: Date = new Date(),
): string {
  if (fecha === undefined || fecha.trim() === "") {
    return obtenerFechaHoyArgentina(referencia);
  }
  return validarFechaIso(fecha);
}

/** Devuelve el mes calendario YYYY-MM correspondiente al horario de Argentina (UTC-3). */
export function obtenerMesActualArgentina(referencia: Date = new Date()): string {
  return obtenerFechaHoyArgentina(referencia).slice(0, 7);
}

/** Valida que una cadena represente un mes calendario válido con formato YYYY-MM. */
export function validarMesIso(mes: string): string {
  const normalizado = mes.trim();
  const coincidencia = FORMATO_MES_ISO.exec(normalizado);
  if (!coincidencia) {
    throw new RangeError("El mes debe tener formato YYYY-MM.");
  }

  const mesNumero = Number(coincidencia[2]);
  if (mesNumero < 1 || mesNumero > 12) {
    throw new RangeError(`El mes ${normalizado} no es un mes válido.`);
  }

  return normalizado;
}

/** Resuelve el mes solicitado o usa el mes actual de Argentina si se omite. */
export function resolverMesArgentina(
  mes?: string,
  referencia: Date = new Date(),
): string {
  if (mes === undefined || mes.trim() === "") {
    return obtenerMesActualArgentina(referencia);
  }
  return validarMesIso(mes);
}
