export interface VentasDiaReporte {
  fecha: string;
  cantidadVentas: number;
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
  ventasDelDia(): Promise<VentasDiaReporte>;
  productosMasVendidos(limite?: number): Promise<ProductoMasVendidoReporte[]>;
  trabajosTecnicos(): Promise<TrabajoTecnicoReporte[]>;
}

export class ConsultarReportesUseCase {
  constructor(private readonly reportesRepository: ReportesRepositoryPort) {}

  ventasDelDia(): Promise<VentasDiaReporte> {
    return this.reportesRepository.ventasDelDia();
  }

  productosMasVendidos(): Promise<ProductoMasVendidoReporte[]> {
    return this.reportesRepository.productosMasVendidos(10);
  }

  trabajosTecnicos(): Promise<TrabajoTecnicoReporte[]> {
    return this.reportesRepository.trabajosTecnicos();
  }
}
