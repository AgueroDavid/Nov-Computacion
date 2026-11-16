import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface OrdenRepositoryParaDiagnostico {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(
    orden: OrdenTrabajo,
    opciones?: { estadoEsperado?: EstadoOrden },
  ): Promise<number>;
}

export class RegistrarDiagnosticoOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaDiagnostico,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(
    idOrden: number,
    diagnostico: string,
    presupuesto: number,
    idEmpleado: number,
  ): Promise<OrdenTrabajo> {
    const empleado = await this.empleadoRepository.obtenerPorId(idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${idEmpleado}.`);
    if (!empleado.esTecnico()) {
      throw new Error("Solo un empleado con rol técnico puede registrar el diagnóstico.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);
    if (orden.estado !== EstadoOrden.EN_REPARACION) {
      throw new Error("El diagnóstico solo puede registrarse con la orden EN_REPARACION.");
    }

    orden.registrarDiagnostico(diagnostico, presupuesto);
    await this.ordenTrabajoRepository.guardar(orden, {
      estadoEsperado: EstadoOrden.EN_REPARACION,
    });
    return orden;
  }
}
