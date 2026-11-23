import { Dinero } from "../src/core/shared/dinero";
import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { Producto } from "../src/core/entities/producto";
import {
  MetodoPago,
  Venta,
  type PoliticaComercial,
} from "../src/core/entities/venta";

describe("Modelo de Dominio: Entidad Venta", () => {
  test("aplica un descuento del 10% al pagar en efectivo", () => {
    const vendedor = new Empleado(1, "Ana", "García", RolEmpleado.VENDEDOR);
    const producto = new Producto(
      "PROD-001",
      "Teclado",
      Dinero.desdeUnidades(50_000),
      10,
    );
    const venta = new Venta(1, new Date("2026-11-13T10:00:00Z"), vendedor);

    venta.agregarProducto(producto);
    venta.setMetodoPago(MetodoPago.EFECTIVO);

    const subtotalEsperado = Dinero.desdeUnidades(50_000);
    const descuentoEsperado = Dinero.desdeUnidades(5_000);
    const totalEsperado = Dinero.desdeUnidades(45_000);

    expect(venta.calcularTotal()).toEqual(totalEsperado);
    expect(venta.subtotal).toEqual(subtotalEsperado);
    expect(venta.descuento).toEqual(descuentoEsperado);
    expect(venta.total).toEqual(totalEsperado);
  });

  test("aplica el interés vigente al pagar con tarjeta de crédito", () => {
    const vendedor = new Empleado(2, "Luis", "López", RolEmpleado.VENDEDOR);
    const producto = new Producto(
      "PROD-002",
      "Notebook",
      Dinero.desdeUnidades(50_000),
      5,
    );
    const venta = new Venta(2, new Date("2026-11-13T10:00:00Z"), vendedor);
    const politica: PoliticaComercial = {
      descuentoEfectivoPorcentaje: 0,
      descuentoEmpleadoPorcentaje: 0,
      interesTarjetaPorcentaje: 15,
    };

    venta.agregarProducto(producto);
    venta.setMetodoPago(MetodoPago.TARJETA_CREDITO);
    venta.calcularTotal(politica);

    expect(venta.subtotal).toEqual(Dinero.desdeUnidades(50_000));
    expect(venta.interes).toEqual(Dinero.desdeUnidades(7_500));
    expect(venta.total).toEqual(Dinero.desdeUnidades(57_500));
  });

  test("soporta múltiples unidades, eliminación de ítems y cancelación antes de confirmar", () => {
    const vendedor = new Empleado(3, "Sofía", "Gómez", RolEmpleado.VENDEDOR);
    const mouse = new Producto("P-M1", "Mouse", Dinero.desdeUnidades(10_000), 20);
    const teclado = new Producto("P-T1", "Teclado", Dinero.desdeUnidades(25_000), 10);
    const venta = new Venta(3, new Date("2026-11-13T11:00:00Z"), vendedor);

    venta.agregarProducto(mouse, 3);
    venta.agregarProducto(teclado, 2);
    expect(venta.subtotal).toEqual(Dinero.desdeUnidades(80_000));

    venta.eliminarProducto("P-T1");
    expect(venta.subtotal).toEqual(Dinero.desdeUnidades(30_000));

    venta.cancelar();
    expect(() => venta.agregarProducto(teclado, 1)).toThrow("ya no está abierta");
  });
});
