import {
  resolverFechaArgentina,
  resolverMesArgentina,
} from "../../core/shared/fecha-argentina";

export interface VentasDiaReporte {
  fecha: string;
  cantidadVentas: number;
  total: number;
  efectivo: number;
  tarjetaCredito: number;
  transferencia: number;
}

export interface VentasMesReporte {
  mes: string;
  cantidadOperaciones: number;
  total: number;
  efectivo: number;
  tarjetaCredito: number;
  transferencia: number;
}

export interface ProductoMasVendidoReporte {
  codigoProducto: string;
  codigoBarras: string;
  nombre: string;
  cantidadVendida: number;
  importeVendido: number;
}

export interface TrabajoTecnicoReporte {
  idEmpleado: number;
  nombre: string;
  apellido: string;
  totalOrdenes: number;
  pendientes: number;
  enReparacion: number;
  finalizadas: number;
  entregadas: number;
  importeTotal: number;
}

export interface ReportesRepositoryPort {
  ventasDelDia(fecha?: string): Promise<VentasDiaReporte>;
  ventasDelMes(mes?: string): Promise<VentasMesReporte>;
  productosMasVendidos(limite?: number): Promise<ProductoMasVendidoReporte[]>;
  trabajosTecnicos(): Promise<TrabajoTecnicoReporte[]>;
}

export class ConsultarReportesUseCase {
  constructor(
    private readonly reportesRepository: ReportesRepositoryPort,
    private readonly reloj: () => Date = () => new Date(),
  ) {}

  ventasDelDia(fecha?: string): Promise<VentasDiaReporte> {
    const fechaObjetivo = resolverFechaArgentina(fecha, this.reloj());
    return this.reportesRepository.ventasDelDia(fechaObjetivo);
  }

  ventasDelMes(mes?: string): Promise<VentasMesReporte> {
    const mesObjetivo = resolverMesArgentina(mes, this.reloj());
    return this.reportesRepository.ventasDelMes(mesObjetivo);
  }

  productosMasVendidos(): Promise<ProductoMasVendidoReporte[]> {
    return this.reportesRepository.productosMasVendidos(10);
  }

  trabajosTecnicos(): Promise<TrabajoTecnicoReporte[]> {
    return this.reportesRepository.trabajosTecnicos();
  }
}
