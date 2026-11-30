import { Cliente } from "../src/core/entities/cliente";
import { Empleado, RolEmpleado } from "../src/core/entities/empleado";
import { EstadoOrden, OrdenTrabajo } from "../src/core/entities/orden-trabajo";
import { MetodoPago } from "../src/core/entities/venta";
import { EntregarOrdenUseCase } from "../src/application/use-cases/entregar-orden.use-case";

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

function crearOrdenFinalizada(): OrdenTrabajo {
  const orden = new OrdenTrabajo(
    cliente,
    tecnico,
    "Notebook",
    "Modelo X",
    "El equipo no enciende",
    new Date(),
    10,
    vendedor,
  );
  orden.cambiarEstado(EstadoOrden.EN_REPARACION);
  orden.cambiarEstado(EstadoOrden.FINALIZADO);
  return orden;
}

function crearUseCase(orden: OrdenTrabajo, empleado: Empleado) {
  let entregaRegistrada = false;
  const useCase = new EntregarOrdenUseCase(
    {
      obtenerPorId: async () => orden,
      guardarEntrega: async () => {
        entregaRegistrada = true;
      },
    },
    {
      obtenerPorId: async () => empleado,
      listarTodos: async () => [empleado],
    },
  );
  return { useCase, fueEntregada: () => entregaRegistrada };
}

describe("EntregarOrdenUseCase", () => {
  test("un vendedor registra la entrega y el cobro de una orden finalizada manteniendo estado FINALIZADO", async () => {
    const orden = crearOrdenFinalizada();
    const { useCase, fueEntregada } = crearUseCase(orden, vendedor);

    const resultado = await useCase.ejecutar(orden.nroOrden!, {
      idVendedor: vendedor.id,
      metodoPago: MetodoPago.TRANSFERENCIA,
    });

    expect(resultado.estado).toBe(EstadoOrden.FINALIZADO);
    expect(resultado.metodoPagoEntrega).toBe(MetodoPago.TRANSFERENCIA);
    expect(resultado.fechaEntrega).toBeInstanceOf(Date);
    expect(fueEntregada()).toBe(true);
  });

  test("rechaza un segundo intento de entrega y cobro sobre una orden ya cobrada", async () => {
    const orden = crearOrdenFinalizada();
    let llamadasGuardar = 0;
    const useCase = new EntregarOrdenUseCase(
      {
        obtenerPorId: async () => orden,
        guardarEntrega: async () => {
          llamadasGuardar += 1;
        },
      },
      {
        obtenerPorId: async () => vendedor,
        listarTodos: async () => [vendedor],
      },
    );

    await useCase.ejecutar(orden.nroOrden!, {
      idVendedor: vendedor.id,
      metodoPago: MetodoPago.EFECTIVO,
    });

    await expect(
      useCase.ejecutar(orden.nroOrden!, {
        idVendedor: vendedor.id,
        metodoPago: MetodoPago.TRANSFERENCIA,
      }),
    ).rejects.toThrow("La orden ya fue entregada y cobrada.");

    expect(llamadasGuardar).toBe(1);
    expect(orden.estado).toBe(EstadoOrden.FINALIZADO);
  });

  test("rechaza la entrega si el empleado es técnico", async () => {
    const orden = crearOrdenFinalizada();
    const { useCase, fueEntregada } = crearUseCase(orden, tecnico);

    await expect(useCase.ejecutar(orden.nroOrden!, {
      idVendedor: tecnico.id,
      metodoPago: MetodoPago.EFECTIVO,
    })).rejects.toThrow("Solo un empleado con rol vendedor");

    expect(fueEntregada()).toBe(false);
    expect(orden.estado).toBe(EstadoOrden.FINALIZADO);
  });

  test("rechaza la entrega si la orden no está finalizada", async () => {
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      "Notebook",
      "Modelo X",
      "El equipo no enciende",
      new Date(),
      11,
      vendedor,
    );
    const { useCase } = crearUseCase(orden, vendedor);

    await expect(useCase.ejecutar(orden.nroOrden!, {
      idVendedor: vendedor.id,
      metodoPago: MetodoPago.EFECTIVO,
    })).rejects.toThrow("Solo se puede entregar una orden en estado FINALIZADO.");
  });
});
