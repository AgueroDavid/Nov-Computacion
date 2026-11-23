export interface DatosCliente {
  nombre: string;
  apellido: string;
  dni: string;
  direccion: string;
  telefono: string;
  codigoPostal: string;
  correo?: string | null | undefined;
}

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Persona que solicita servicios técnicos y, opcionalmente, realiza ventas. */
export class Cliente {
  private idActual: number | null;
  private datos: Omit<DatosCliente, "correo"> & { correo: string | null };

  constructor(id: number | null, datos: DatosCliente) {
    if (id !== null && (!Number.isInteger(id) || id <= 0)) {
      throw new RangeError("El id del cliente debe ser positivo.");
    }
    this.validar(datos);
    this.idActual = id;
    this.datos = this.normalizar(datos);
  }

  get id(): number | null { return this.idActual; }
  get nombre(): string { return this.datos.nombre; }
  get apellido(): string { return this.datos.apellido; }
  get dni(): string { return this.datos.dni; }
  get direccion(): string { return this.datos.direccion; }
  get telefono(): string { return this.datos.telefono; }
  get codigoPostal(): string { return this.datos.codigoPostal; }
  get correo(): string | null { return this.datos.correo; }

  actualizarDatos(datos: DatosCliente): void {
    this.validar(datos);
    this.datos = this.normalizar(datos);
  }

  asignarId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new RangeError("El id del cliente debe ser positivo.");
    }
    if (this.idActual !== null && this.idActual !== id) {
      throw new Error("No se puede reemplazar la identidad de un cliente persistido.");
    }
    this.idActual = id;
  }

  private normalizar(datos: DatosCliente): Omit<DatosCliente, "correo"> & { correo: string | null } {
    const correoLimpio = typeof datos.correo === "string" && datos.correo.trim().length > 0
      ? datos.correo.trim()
      : null;
    return {
      nombre: datos.nombre,
      apellido: datos.apellido,
      dni: datos.dni,
      direccion: datos.direccion,
      telefono: datos.telefono,
      codigoPostal: datos.codigoPostal,
      correo: correoLimpio,
    };
  }

  private validar(datos: DatosCliente): void {
    if (!datos || typeof datos !== "object") {
      throw new Error("Los datos del cliente son obligatorios.");
    }

    const camposObligatorios: (Exclude<keyof DatosCliente, "correo">)[] = [
      "nombre",
      "apellido",
      "dni",
      "direccion",
      "telefono",
      "codigoPostal",
    ];
    for (const campo of camposObligatorios) {
      const valor = datos[campo];
      if (typeof valor !== "string" || valor.trim().length === 0) {
        throw new Error(`El dato obligatorio '${campo}' del cliente no puede estar vacío.`);
      }
    }

    if (datos.correo !== undefined && datos.correo !== null) {
      if (typeof datos.correo !== "string") {
        throw new Error("El correo electrónico del cliente no es válido.");
      }
      const correo = datos.correo.trim();
      if (correo.length > 0 && !REGEX_CORREO.test(correo)) {
        throw new Error("El formato del correo electrónico del cliente no es válido.");
      }
    }
  }
}
