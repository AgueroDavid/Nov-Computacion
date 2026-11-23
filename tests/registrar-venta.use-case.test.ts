import { Dinero } from "../src/core/shared/dinero";
import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { Producto } from "../src/core/entities/producto";
import { MetodoPago, type Venta } from "../src/core/entities/venta";
import {
  RegistrarVentaUseCase,
  type RegistrarVentaDTO,
} from "../src/application/use-cases/registrar-venta.use-case";

describe("RegistrarVentaUseCase", () => {
  test("usa el precio y stock del catálogo, incluso al buscar por código de barras", async () => {
    const productoCatalogo = new Producto(
      "P001",
      "Memoria RAM 16GB",
      Dinero.desdeUnidades(50_000),
      10,
      "7790000000013",
    );
    let ventaGuardada: Venta | undefined;
    const ventaRepository = {
      guardarVenta: async (venta: Venta) => {
        ventaGuardada = venta;
        return 1;
      },
    };
    const productoRepository = {
      obtenerPorCodigo: async (codigo: string) =>
        codigo === productoCatalogo.codigoBarras ? productoCatalogo : null,
    };
    const empleadoRepository = {
      obtenerPorId: async () => new Empleado(7, "Vendedor", "Prueba", RolEmpleado.VENDEDOR),
      listarTodos: async () => [],
    };
    const useCase = new RegistrarVentaUseCase(ventaRepository, productoRepository, empleadoRepository);
    const dto: RegistrarVentaDTO = {
      idEmpleado: 7,
      metodoPago: MetodoPago.EFECTIVO,
      detalles: [{ codigoProducto: "7790000000013", precioUnitario: 1, cantidad: 2 }],
    };

    await useCase.ejecutar(dto);

    expect(ventaGuardada).toBeDefined();
    expect(ventaGuardada?.subtotal.enUnidades()).toBe(100_000);
    expect(ventaGuardada?.descuento.enUnidades()).toBe(10_000);
    expect(ventaGuardada?.total.enUnidades()).toBe(90_000);
  });

  test("rechaza un producto que no existe en el catálogo", async () => {
    const useCase = new RegistrarVentaUseCase(
      { guardarVenta: async () => 1 },
      { obtenerPorCodigo: async () => null },
      {
        obtenerPorId: async () => new Empleado(1, "Vendedor", "Prueba", RolEmpleado.VENDEDOR),
        listarTodos: async () => [],
      },
    );

    await expect(useCase.ejecutar({
      idEmpleado: 1,
      metodoPago: MetodoPago.EFECTIVO,
      detalles: [{ codigoProducto: "NO-EXISTE", cantidad: 1 }],
    })).rejects.toThrow("No existe el producto NO-EXISTE.");
  });

  test("permite modificar porcentajes de descuento e interés sin cambiar el código", async () => {
    const producto = new Producto("P001", "SSD 1TB", Dinero.desdeUnidades(100_000), 5);
    const useCase = new RegistrarVentaUseCase(
      { guardarVenta: async () => 42 },
      { obtenerPorCodigo: async () => producto },
      {
        obtenerPorId: async () => new Empleado(1, "Vendedor", "Prueba", RolEmpleado.VENDEDOR),
        listarTodos: async () => [],
      },
    );

    useCase.actualizarPoliticaComercial({
      descuentoEfectivoPorcentaje: 15,
      descuentoEmpleadoPorcentaje: 25,
      interesTarjetaPorcentaje: 12,
    });

    const ventaEmpleado = await useCase.ejecutar({
      idEmpleado: 1,
      metodoPago: MetodoPago.EFECTIVO,
      compradorEsEmpleado: true,
      detalles: [{ codigoProducto: "P001", cantidad: 1 }],
    });
    expect(ventaEmpleado.descuento).toBe(25_000);
    expect(ventaEmpleado.total).toBe(75_000);

    const ventaTarjeta = await useCase.ejecutar({
      idEmpleado: 1,
      metodoPago: MetodoPago.TARJETA_CREDITO,
      comprobanteTarjetaFirmado: true,
      detalles: [{ codigoProducto: "P001", cantidad: 1 }],
    });
    expect(ventaTarjeta.interes).toBe(12_000);
    expect(ventaTarjeta.total).toBe(112_000);

    expect(() =>
      useCase.actualizarPoliticaComercial({
        descuentoEfectivoPorcentaje: 110,
        descuentoEmpleadoPorcentaje: 20,
        interesTarjetaPorcentaje: 0,
      }),
    ).toThrow("entre 0 y 100");
  });
});
