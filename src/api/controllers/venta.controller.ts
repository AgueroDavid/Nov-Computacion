import type { Request, Response } from "express";
import type { PoliticaComercial } from "../../core/entities/venta";
import {
  RegistrarVentaUseCase,
  type RegistrarVentaDTO,
} from "../../application/use-cases/registrar-venta.use-case";

export class VentaController {
  constructor(private readonly registrarVentaUseCase: RegistrarVentaUseCase) {}

  obtenerPolitica(_req: Request, res: Response): void {
    res.status(200).json(this.registrarVentaUseCase.obtenerPoliticaComercial());
  }

  actualizarPolitica(req: Request, res: Response): void {
    try {
      const actual = this.registrarVentaUseCase.obtenerPoliticaComercial();
      const body = req.body as Partial<PoliticaComercial>;
      const actualizada = this.registrarVentaUseCase.actualizarPoliticaComercial({
        descuentoEfectivoPorcentaje:
          body.descuentoEfectivoPorcentaje ?? actual.descuentoEfectivoPorcentaje,
        descuentoEmpleadoPorcentaje:
          body.descuentoEmpleadoPorcentaje ?? actual.descuentoEmpleadoPorcentaje,
        interesTarjetaPorcentaje:
          body.interesTarjetaPorcentaje ?? actual.interesTarjetaPorcentaje,
      });
      res.status(200).json(actualizada);
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "No se pudo actualizar la política comercial.";
      res.status(400).json({ error: mensaje });
    }
  }

  async registrar(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as RegistrarVentaDTO;
      const resultado = await this.registrarVentaUseCase.ejecutar(dto);
      res.status(201).json({
        ...resultado,
        mensaje: "Venta registrada correctamente.",
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar la venta.";

      res.status(400).json({ error: mensaje });
    }
  }
}
