import { Router, type Router as ExpressRouter } from "express";
import { ReportesController } from "../controllers/reportes.controller";

export function crearReportesRouter(controller: ReportesController): ExpressRouter {
  const router = Router();
  router.get("/ventas-dia", controller.ventasDia.bind(controller));
  router.get("/ventas-mensuales", controller.ventasMensuales.bind(controller));
  router.get("/top-productos", controller.topProductos.bind(controller));
  router.get("/trabajos-tecnicos", controller.trabajosTecnicos.bind(controller));
  return router;
}
