import { Dinero } from "../src/core/shared/dinero";
import { Producto } from "../src/core/entities/producto";
import { ListarProductosUseCase } from "../src/application/use-cases/listar-productos.use-case";
import { CrearProductoUseCase } from "../src/application/use-cases/crear-producto.use-case";
import {
  ActualizarProductoUseCase,
  type DatosActualizacionProducto,
} from "../src/application/use-cases/actualizar-producto.use-case";
import { IngresarStockProductoUseCase } from "../src/application/use-cases/ingresar-stock-producto.use-case";
import { EliminarProductoUseCase } from "../src/application/use-cases/eliminar-producto.use-case";
import { RestaurarProductoUseCase } from "../src/application/use-cases/restaurar-producto.use-case";

function productoDePrueba(stock = 10): Producto {
  return new Producto(
    "P001",
    "Memoria RAM 16GB",
    Dinero.desdeUnidades(50_000),
    stock,
    "7790000000013",
  );
}

describe("ListarProductosUseCase", () => {
  test("delega la búsqueda en el repositorio", async () => {
    const productos = [productoDePrueba()];
    let terminoRecibido: string | undefined;
    const useCase = new ListarProductosUseCase({
      listar: async (termino?: string) => {
        terminoRecibido = termino;
        return productos;
      },
    });

    const resultado = await useCase.ejecutar("  RAM  ");

    expect(terminoRecibido).toBe("  RAM  ");
    expect(resultado).toEqual(productos);
  });
});

describe("CrearProductoUseCase", () => {
  test("normaliza los datos y usa el código como código de barras por defecto", async () => {
    let productoGuardado: Producto | undefined;
    const useCase = new CrearProductoUseCase({
      crear: async (producto: Producto) => {
        productoGuardado = producto;
        return { producto, reactivado: false };
      },
    });

    await useCase.ejecutar({
      codigo: "  P002  ",
      nombre: "  SSD 1 TB  ",
      precioUnitario: 125_000.5,
      stock: 3,
    });

    expect(productoGuardado?.codigo).toBe("P002");
    expect(productoGuardado?.nombre).toBe("SSD 1 TB");
    expect(productoGuardado?.codigoBarras).toBe("P002");
    expect(productoGuardado?.precioActual.enUnidades()).toBe(125_000.5);
    expect(productoGuardado?.stock).toBe(3);
  });

  test("asigna stock cero cuando no se informa", async () => {
    let productoGuardado: Producto | undefined;
    const useCase = new CrearProductoUseCase({
      crear: async (producto: Producto) => {
        productoGuardado = producto;
        return { producto, reactivado: false };
      },
    });

    await useCase.ejecutar({
      codigo: "P003",
      nombre: "Teclado",
      precioUnitario: 10_000,
    });

    expect(productoGuardado?.stock).toBe(0);
  });

  test.each([
    [{ codigo: "", nombre: "Prod", precioUnitario: 10 }, "código"],
    [{ codigo: "P1", nombre: "  ", precioUnitario: 10 }, "nombre"],
    [{ codigo: "P1", nombre: "Prod", precioUnitario: -1 }, "precio"],
    [{ codigo: "P1", nombre: "Prod", precioUnitario: 10, stock: 1.5 }, "stock"],
    [{ codigo: "P1", nombre: "Prod", precioUnitario: 10, stock: -1 }, "stock"],
  ])("rechaza datos inválidos %#", async (dto, mensaje) => {
    const useCase = new CrearProductoUseCase({
      crear: async (producto: Producto) => ({ producto, reactivado: false }),
    });

    await expect(useCase.ejecutar(dto)).rejects.toThrow(mensaje);
  });
});

describe("ActualizarProductoUseCase", () => {
  test("preserva los campos no enviados y actualiza el precio actual", async () => {
    const actual = productoDePrueba();
    let datosActualizacion:
      | { codigoActual: string; datos: DatosActualizacionProducto }
      | undefined;
    const useCase = new ActualizarProductoUseCase({
      obtenerPorCodigo: async (codigo: string) =>
        codigo === "P001" || codigo === "7790000000013" ? actual : null,
      actualizar: async (codigoActual: string, datos: DatosActualizacionProducto) => {
        datosActualizacion = { codigoActual, datos };
        return new Producto(
          datos.codigo,
          datos.nombre,
          Dinero.desdeUnidades(datos.precioUnitario),
          actual.stock,
          datos.codigoBarras,
        );
      },
    });

    const resultado = await useCase.ejecutar("7790000000013", {
      precioUnitario: 60_000,
    });

    expect(datosActualizacion?.codigoActual).toBe("P001");
    expect(datosActualizacion?.datos).toEqual({
      codigo: "P001",
      codigoBarras: "7790000000013",
      nombre: "Memoria RAM 16GB",
      precioUnitario: 60_000,
    });
    expect(resultado.stock).toBe(10);
  });

  test("rechaza una actualización sin datos o con precio negativo", async () => {
    const useCase = new ActualizarProductoUseCase({
      obtenerPorCodigo: async () => productoDePrueba(),
      actualizar: async () => null,
    });

    await expect(useCase.ejecutar("P001", {})).rejects.toThrow("al menos un dato");
    await expect(useCase.ejecutar("P001", { nombre: "  " }))
      .rejects.toThrow("nombre");
    await expect(useCase.ejecutar("P001", { precioUnitario: -5 }))
      .rejects.toThrow("precio");
  });

  test("rechaza un producto inexistente", async () => {
    const useCase = new ActualizarProductoUseCase({
      obtenerPorCodigo: async () => null,
      actualizar: async () => null,
    });

    await expect(useCase.ejecutar("NO-EXISTE", { nombre: "Otro" }))
      .rejects.toThrow("No existe el producto NO-EXISTE.");
  });
});

describe("IngresarStockProductoUseCase", () => {
  test("suma la cantidad sobre el stock del producto encontrado por código de barras", async () => {
    const actual = productoDePrueba();
    let stockSolicitado: { codigo: string; cantidad: number } | undefined;
    const useCase = new IngresarStockProductoUseCase({
      obtenerPorCodigo: async (codigo: string) =>
        codigo === "7790000000013" ? actual : null,
      ingresarStock: async (codigo: string, cantidad: number) => {
        stockSolicitado = { codigo, cantidad };
        return new Producto(
          actual.codigo,
          actual.nombre,
          actual.precioActual,
          10 + cantidad,
          actual.codigoBarras,
        );
      },
    });

    const resultado = await useCase.ejecutar("7790000000013", 4);

    expect(stockSolicitado).toEqual({ codigo: "P001", cantidad: 4 });
    expect(resultado.stock).toBe(14);
  });

  test.each([0, -1, 1.5])("rechaza la cantidad inválida %p", async (cantidad) => {
    const useCase = new IngresarStockProductoUseCase({
      obtenerPorCodigo: async () => productoDePrueba(),
      ingresarStock: async () => null,
    });

    await expect(useCase.ejecutar("P001", cantidad))
      .rejects.toThrow("entero positivo");
  });

  test("rechaza un producto inexistente", async () => {
    const useCase = new IngresarStockProductoUseCase({
      obtenerPorCodigo: async () => null,
      ingresarStock: async () => null,
    });

    await expect(useCase.ejecutar("NO-EXISTE", 1))
      .rejects.toThrow("No existe el producto NO-EXISTE.");
  });
});


describe("EliminarProductoUseCase", () => {
  test("solicita la baja lógica del producto", async () => {
    let codigoEliminado: string | undefined;
    const useCase = new EliminarProductoUseCase({
      eliminar: async (codigo: string) => {
        codigoEliminado = codigo;
        return true;
      },
    });

    await useCase.ejecutar("P001");

    expect(codigoEliminado).toBe("P001");
  });

  test("rechaza un producto inexistente o un código vacío", async () => {
    const useCase = new EliminarProductoUseCase({
      eliminar: async () => false,
    });

    await expect(useCase.ejecutar("NO-EXISTE"))
      .rejects.toThrow("No existe el producto NO-EXISTE.");
    await expect(useCase.ejecutar("  ")).rejects.toThrow("obligatorio");
  });
});

describe("RestaurarProductoUseCase", () => {
  test("devuelve el producto restaurado y activo", async () => {
    const useCase = new RestaurarProductoUseCase({
      restaurar: async (codigo: string) => new Producto(
        codigo,
        "Producto restaurado",
        Dinero.desdeUnidades(10_000),
        2,
        codigo,
        true,
      ),
    });

    const producto = await useCase.ejecutar("P001");

    expect(producto.codigo).toBe("P001");
    expect(producto.activo).toBe(true);
  });

  test("rechaza un producto inexistente", async () => {
    const useCase = new RestaurarProductoUseCase({
      restaurar: async () => null,
    });

    await expect(useCase.ejecutar("NO-EXISTE"))
      .rejects.toThrow("No existe el producto NO-EXISTE.");
  });
});
