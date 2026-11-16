import type { Request, Response } from "express";
import { ConsultarReportesUseCase } from "../../application/use-cases/consultar-reportes.use-case";

export class ReportesController {
  constructor(private readonly consultarReportesUseCase: ConsultarReportesUseCase) {}

  async ventasDia(_req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await this.consultarReportesUseCase.ventasDelDia());
    } catch (error) {
      this.responderError(res, error);
    }
  }

  async topProductos(_req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await this.consultarReportesUseCase.productosMasVendidos());
    } catch (error) {
      this.responderError(res, error);
    }
  }

  async trabajosTecnicos(_req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await this.consultarReportesUseCase.trabajosTecnicos());
    } catch (error) {
      this.responderError(res, error);
    }
  }

  private responderError(res: Response, error: unknown): void {
    const mensaje = error instanceof Error ? error.message : "No se pudo generar el reporte.";
    res.status(500).json({ error: mensaje });
  }
}
