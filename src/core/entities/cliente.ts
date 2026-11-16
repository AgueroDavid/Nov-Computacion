export interface DatosCliente {
  nombre: string;
  apellido: string;
  dni: string;
  direccion: string;
  telefono: string;
  codigoPostal: string;
}

/** Persona que solicita servicios técnicos y, opcionalmente, realiza ventas. */
export class Cliente {
  private idActual: number | null;

  constructor(id: number | null, private datos: DatosCliente) {
    if (id !== null && (!Number.isInteger(id) || id <= 0)) {
      throw new RangeError("El id del cliente debe ser positivo.");
    }
    this.validar(datos);
    this.idActual = id;
  }

  get id(): number | null { return this.idActual; }
  get nombre(): string { return this.datos.nombre; }
  get apellido(): string { return this.datos.apellido; }
  get dni(): string { return this.datos.dni; }
  get direccion(): string { return this.datos.direccion; }
  get telefono(): string { return this.datos.telefono; }
  get codigoPostal(): string { return this.datos.codigoPostal; }

  actualizarDatos(datos: DatosCliente): void {
    this.validar(datos);
    this.datos = { ...datos };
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

  private validar(datos: DatosCliente): void {
    if (!datos || typeof datos !== "object") {
      throw new Error("Los datos del cliente son obligatorios.");
    }

    const camposObligatorios: (keyof DatosCliente)[] = [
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
  }
}
