/** Importe monetario expresado en centavos para evitar errores de coma flotante. */
export class Dinero {
  private constructor(readonly centavos: number) {
    if (!Number.isSafeInteger(centavos)) {
      throw new RangeError("El importe debe poder representarse como centavos enteros.");
    }
  }

  static desdeCentavos(centavos: number): Dinero {
    return new Dinero(centavos);
  }

  static desdeUnidades(unidades: number): Dinero {
    if (!Number.isFinite(unidades)) {
      throw new RangeError("El importe debe ser un número finito.");
    }
    return new Dinero(Math.round(unidades * 100));
  }

  static cero(): Dinero {
    return new Dinero(0);
  }

  sumar(otro: Dinero): Dinero {
    return new Dinero(this.centavos + otro.centavos);
  }

  restar(otro: Dinero): Dinero {
    return new Dinero(this.centavos - otro.centavos);
  }

  multiplicarPor(cantidad: number): Dinero {
    if (!Number.isFinite(cantidad)) {
      throw new RangeError("El multiplicador debe ser un número finito.");
    }
    return new Dinero(Math.round(this.centavos * cantidad));
  }

  aplicarPorcentaje(porcentaje: number): Dinero {
    if (!Number.isFinite(porcentaje) || porcentaje < 0) {
      throw new RangeError("El porcentaje debe ser un número no negativo.");
    }
    return new Dinero(Math.round((this.centavos * porcentaje) / 100));
  }

  esNegativo(): boolean {
    return this.centavos < 0;
  }

  comparar(otro: Dinero): number {
    return Math.sign(this.centavos - otro.centavos);
  }

  enUnidades(): number {
    return this.centavos / 100;
  }
}
