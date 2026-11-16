import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { ListarEmpleadosUseCase } from "../src/application/use-cases/listar-empleados.use-case";
import { CrearEmpleadoUseCase } from "../src/application/use-cases/crear-empleado.use-case";
import { ActualizarEmpleadoUseCase } from "../src/application/use-cases/actualizar-empleado.use-case";
import { EliminarEmpleadoUseCase } from "../src/application/use-cases/eliminar-empleado.use-case";

function empleadoDePrueba(): Empleado {
  return new Empleado(
    7,
    "Ana",
    "García",
    RolEmpleado.VENDEDOR,
    "LEG-0007",
  );
}

describe("ListarEmpleadosUseCase", () => {
  test("delega el listado en el repositorio", async () => {
    const empleados = [empleadoDePrueba()];
    const useCase = new ListarEmpleadosUseCase({
      obtenerPorId: async () => null,
      listarTodos: async () => empleados,
    });

    await expect(useCase.ejecutar()).resolves.toEqual(empleados);
  });
});

describe("CrearEmpleadoUseCase", () => {
  test("normaliza nombre y apellido y delega el alta con el rol elegido", async () => {
    let datosRecibidos:
      | { nombre: string; apellido: string; rol: RolEmpleado }
      | undefined;
    const creado = empleadoDePrueba();
    const useCase = new CrearEmpleadoUseCase({
      crear: async (datos) => {
        datosRecibidos = datos;
        return creado;
      },
    });

    const resultado = await useCase.ejecutar({
      nombre: "  Ana  ",
      apellido: "  García ",
      rol: RolEmpleado.VENDEDOR,
    });

    expect(datosRecibidos).toEqual({
      nombre: "Ana",
      apellido: "García",
      rol: RolEmpleado.VENDEDOR,
    });
    expect(resultado).toBe(creado);
  });

  test.each([
    [{ nombre: "  ", apellido: "García", rol: RolEmpleado.VENDEDOR }, "nombre"],
    [{ nombre: "Ana", apellido: " ", rol: RolEmpleado.VENDEDOR }, "apellido"],
    [{ nombre: "Ana", apellido: "García", rol: "ADMIN" }, "rol"],
  ])("rechaza datos inválidos %#", async (dto, mensaje) => {
    const useCase = new CrearEmpleadoUseCase({
      crear: async () => empleadoDePrueba(),
    });

    await expect(useCase.ejecutar(dto as never)).rejects.toThrow(mensaje);
  });
});

describe("ActualizarEmpleadoUseCase", () => {
  test("preserva los campos no informados y actualiza el rol", async () => {
    const actual = empleadoDePrueba();
    let datosRecibidos:
      | { id: number; nombre: string; apellido: string; rol: RolEmpleado }
      | undefined;
    const useCase = new ActualizarEmpleadoUseCase({
      obtenerPorId: async () => actual,
      actualizar: async (id, datos) => {
        datosRecibidos = { id, ...datos };
        return new Empleado(
          id,
          datos.nombre,
          datos.apellido,
          datos.rol,
          actual.legajo,
        );
      },
    });

    const resultado = await useCase.ejecutar(7, { rol: RolEmpleado.TECNICO });

    expect(datosRecibidos).toEqual({
      id: 7,
      nombre: "Ana",
      apellido: "García",
      rol: RolEmpleado.TECNICO,
    });
    expect(resultado.rol).toBe(RolEmpleado.TECNICO);
  });

  test("rechaza actualizaciones inválidas o de empleados inexistentes", async () => {
    const useCase = new ActualizarEmpleadoUseCase({
      obtenerPorId: async () => empleadoDePrueba(),
      actualizar: async () => null,
    });

    await expect(useCase.ejecutar(7, {})).rejects.toThrow("al menos un dato");
    await expect(useCase.ejecutar(7, { nombre: "  " })).rejects.toThrow("nombre");
    await expect(useCase.ejecutar(7, { rol: "ADMIN" as RolEmpleado }))
      .rejects.toThrow("rol");
    await expect(useCase.ejecutar(0, { nombre: "Ana" }))
      .rejects.toThrow("id");

    const inexistente = new ActualizarEmpleadoUseCase({
      obtenerPorId: async () => null,
      actualizar: async () => null,
    });
    await expect(inexistente.ejecutar(99, { nombre: "Ana" }))
      .rejects.toThrow("No existe el empleado activo 99.");
  });
});

describe("EliminarEmpleadoUseCase", () => {
  test("solicita la baja lógica del empleado", async () => {
    let idEliminado: number | undefined;
    const useCase = new EliminarEmpleadoUseCase({
      eliminar: async (id) => {
        idEliminado = id;
        return true;
      },
    });

    await useCase.ejecutar(7);

    expect(idEliminado).toBe(7);
  });

  test("rechaza un empleado inexistente o un id inválido", async () => {
    const useCase = new EliminarEmpleadoUseCase({
      eliminar: async () => false,
    });

    await expect(useCase.ejecutar(99)).rejects.toThrow("No existe el empleado activo 99.");
    await expect(useCase.ejecutar(0)).rejects.toThrow("id");
  });
});
