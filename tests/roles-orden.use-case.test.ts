import { Cliente } from "../src/core/entities/cliente";
import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { EstadoOrden, OrdenTrabajo } from "../src/core/entities/orden-trabajo";
import { Producto } from "../src/core/entities/producto";
import { Dinero } from "../src/core/shared/dinero";
import { AgregarRepuestoUseCase } from "../src/application/use-cases/agregar-repuesto.use-case";
import { CambiarEstadoOrdenUseCase } from "../src/application/use-cases/cambiar-estado-orden.use-case";
import { FinalizarOrdenUseCase } from "../src/application/use-cases/finalizar-orden.use-case";

const cliente = new Cliente(1, {
  nombre: "María",
  apellido: "Pérez",
  dni: "30111222",
  direccion: "Calle 123",
  telefono: "3515550101",
  codigoPostal: "5000",
});
const tecnico = new Empleado(1, "Carlos", "Técnico", RolEmpleado.TECNICO);
const vendedor = new Empleado(2, "Lucía", "Vendedora", RolEmpleado.VENDEDOR);
const producto = new Producto("P001", "SSD", Dinero.desdeUnidades(25_000), 10);

function crearOrdenEnReparacion(): OrdenTrabajo {
  const orden = new OrdenTrabajo(
    cliente,
    tecnico,
    "Notebook",
    "Modelo X",
    "El equipo no enciende",
    new Date(),
    1,
    vendedor,
  );
  orden.cambiarEstado(EstadoOrden.EN_REPARACION);
  return orden;
}

function empleadoRepository(empleado: Empleado) {
  return {
    obtenerPorId: async () => empleado,
    listarTodos: async () => [empleado],
  };
}

describe("Restricciones de rol en órdenes de trabajo", () => {
  test("un vendedor no puede agregar repuestos", async () => {
    const orden = crearOrdenEnReparacion();
    const useCase = new AgregarRepuestoUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      { obtenerPorCodigo: async () => producto },
      empleadoRepository(vendedor),
    );

    await expect(
      useCase.ejecutar(1, "P001", 1, vendedor.id),
    ).rejects.toThrow("Solo un empleado con rol técnico puede agregar repuestos");
  });

  test("un vendedor no puede finalizar una reparación", async () => {
    const orden = crearOrdenEnReparacion();
    const useCase = new FinalizarOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      empleadoRepository(vendedor),
    );

    await expect(
      useCase.ejecutar(1, 10_000, vendedor.id),
    ).rejects.toThrow("Solo un empleado con rol técnico puede finalizar");
  });

  test("un vendedor no puede iniciar la reparación", async () => {
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo X",
      "El equipo no enciende",
      new Date(),
      2,
      vendedor,
    );
    const useCase = new CambiarEstadoOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      empleadoRepository(vendedor),
    );

    await expect(
      useCase.ejecutar(1, EstadoOrden.EN_REPARACION, vendedor.id),
    ).rejects.toThrow("Solo un empleado con rol técnico puede cambiar el estado");
  });

  test("rechaza estados fuera del ciclo oficial de 3 estados en el endpoint genérico", async () => {
    const orden = crearOrdenEnReparacion();
    const useCase = new CambiarEstadoOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      empleadoRepository(tecnico),
    );

    await expect(
      useCase.ejecutar(1, "ESTADO_INEXISTENTE" as EstadoOrden, tecnico.id),
    ).rejects.toThrow("El estado solicitado no es válido");
  });

  test("no se puede finalizar por el endpoint genérico de estados", async () => {
    const orden = crearOrdenEnReparacion();
    const useCase = new CambiarEstadoOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      empleadoRepository(tecnico),
    );

    await expect(
      useCase.ejecutar(1, EstadoOrden.FINALIZADO, tecnico.id),
    ).rejects.toThrow("La finalización debe registrarse con el caso de uso");
  });

  test("finalizar rechaza costo de mano de obra cero o negativo", async () => {
    const orden = crearOrdenEnReparacion();
    const useCase = new FinalizarOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      empleadoRepository(tecnico),
    );

    await expect(useCase.ejecutar(1, 0, tecnico.id)).rejects.toThrow("mayor a cero");
    await expect(useCase.ejecutar(1, -500, tecnico.id)).rejects.toThrow("mayor a cero");
  });

  test("agregar repuesto rechaza cuando el stock es insuficiente", async () => {
    const orden = crearOrdenEnReparacion();
    const productoConPocoStock = new Producto("P001", "SSD", Dinero.desdeUnidades(25_000), 1);
    const useCase = new AgregarRepuestoUseCase(
      {
        obtenerPorId: async () => orden,
        guardar: async () => 1,
      },
      { obtenerPorCodigo: async () => productoConPocoStock },
      empleadoRepository(tecnico),
    );

    await expect(
      useCase.ejecutar(1, "P001", 3, tecnico.id),
    ).rejects.toThrow("Stock insuficiente");
  });
});
