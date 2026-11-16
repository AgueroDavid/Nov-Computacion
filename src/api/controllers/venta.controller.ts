import type { Request, Response } from "express";
import {
  RegistrarVentaUseCase,
  type RegistrarVentaDTO,
} from "../../application/use-cases/registrar-venta.use-case";

export class VentaController {
  constructor(private readonly registrarVentaUseCase: RegistrarVentaUseCase) {}

  obtenerPolitica(_req: Request, res: Response): void {
    res.status(200).json(this.registrarVentaUseCase.obtenerPoliticaComercial());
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
