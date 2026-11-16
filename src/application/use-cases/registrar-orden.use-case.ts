import { Cliente } from "../../core/entities/cliente";
import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { OrdenTrabajo } from "../../core/entities/orden-trabajo";

export interface RegistrarOrdenDTO {
  idCliente: number;
  idTecnico: number;
  idVendedor: number;
  equipo: string;
  modelo: string;
  fallaReportada: string;
  /** Fecha estimada de entrega del equipo; opcional según el caso de uso. */
  fechaAproxSalida?: string | null;
}

/** Puerto de persistencia que mantiene la aplicación independiente de PostgreSQL. */
export interface OrdenTrabajoRepositoryPort {
  guardar(orden: OrdenTrabajo): Promise<number>;
}

export class RegistrarOrdenUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenTrabajoRepositoryPort,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(dto: RegistrarOrdenDTO): Promise<number> {
    // El agregado necesita referencias de dominio. La persistencia utiliza sus
    // identidades y rehidrata los datos completos desde las tablas relacionadas.
    const cliente = new Cliente(dto.idCliente, {
      nombre: `Cliente ${dto.idCliente}`,
      apellido: "Registrado",
      dni: `REF-${dto.idCliente}`,
      direccion: "No especificada",
      telefono: "No especificado",
      codigoPostal: "0000",
    });

    const vendedor = await this.empleadoRepository.obtenerPorId(dto.idVendedor);
    if (!vendedor) throw new Error(`No existe el empleado ${dto.idVendedor}.`);
    if (!vendedor.esVendedor()) {
      throw new Error("Solo un empleado con rol vendedor puede registrar el ingreso de equipos.");
    }

    const tecnico = await this.empleadoRepository.obtenerPorId(dto.idTecnico);
    if (!tecnico) throw new Error(`No existe el empleado ${dto.idTecnico}.`);
    if (!tecnico.esTecnico()) {
      throw new Error("El empleado asignado a la orden debe tener el rol de técnico.");
    }

    let fechaAproxSalida: Date | null = null;
    if (dto.fechaAproxSalida) {
      fechaAproxSalida = new Date(dto.fechaAproxSalida);
      if (Number.isNaN(fechaAproxSalida.getTime())) {
        throw new Error("La fecha aproximada de salida no es válida.");
      }
    }

    const fechaCreacion = new Date();
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      dto.equipo,
      dto.modelo,
      dto.fallaReportada,
      fechaCreacion,
      null,
      vendedor,
      fechaAproxSalida,
    );

    return this.ordenTrabajoRepository.guardar(orden);
  }
}
