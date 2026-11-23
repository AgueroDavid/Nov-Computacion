import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenRepositoryParaFinalizar {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(
    orden: OrdenTrabajo,
    opciones?: { estadoEsperado?: EstadoOrden },
  ): Promise<number>;
}

export class FinalizarOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaFinalizar,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(
    idOrden: number,
    costoManoObra: number,
    idEmpleado: number,
  ): Promise<OrdenTrabajo> {
    if (typeof costoManoObra !== "number" || !Number.isFinite(costoManoObra) || costoManoObra <= 0) {
      throw new RangeError("El costo de mano de obra debe ser un número mayor a cero.");
    }

    const empleado = await this.empleadoRepository.obtenerPorId(idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${idEmpleado}.`);
    if (!empleado.esTecnico()) {
      throw new Error("Solo un empleado con rol técnico puede finalizar una reparación.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);

    orden.finalizar(costoManoObra);
    await this.ordenTrabajoRepository.guardar(orden, {
      estadoEsperado: EstadoOrden.EN_REPARACION,
    });
    return orden;
  }
}
