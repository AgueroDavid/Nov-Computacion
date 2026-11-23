import type { Request, Response } from "express";
import { ConsultarReportesUseCase } from "../../application/use-cases/consultar-reportes.use-case";

export class ReportesController {
  constructor(private readonly consultarReportesUseCase: ConsultarReportesUseCase) {}

  async ventasDia(req: Request, res: Response): Promise<void> {
    try {
      if (req.query.periodo === "mes") {
        await this.ventasMensuales(req, res);
        return;
      }

      const fechaQuery = req.query.fecha;
      if (fechaQuery !== undefined && typeof fechaQuery !== "string") {
        res.status(400).json({ error: "La fecha debe tener formato YYYY-MM-DD." });
        return;
      }

      res.status(200).json(await this.consultarReportesUseCase.ventasDelDia(fechaQuery));
    } catch (error) {
      this.responderError(res, error);
    }
  }

  async ventasMensuales(req: Request, res: Response): Promise<void> {
    try {
      const mesQuery = req.query.mes;
      if (mesQuery !== undefined && typeof mesQuery !== "string") {
        res.status(400).json({ error: "El mes debe tener formato YYYY-MM." });
        return;
      }

      res.status(200).json(await this.consultarReportesUseCase.ventasDelMes(mesQuery));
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
    const status = error instanceof RangeError ? 400 : 500;
    res.status(status).json({ error: mensaje });
  }
}
