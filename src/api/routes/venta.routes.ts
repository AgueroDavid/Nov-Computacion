import { Router, type Router as ExpressRouter } from "express";
import { VentaController } from "../controllers/venta.controller";

/** Construye las rutas de venta con el controlador inyectado por el composition root. */
export function crearVentaRouter(controller: VentaController): ExpressRouter {
  const router = Router();
  router.get("/politica", controller.obtenerPolitica.bind(controller));
  router.put("/politica", controller.actualizarPolitica.bind(controller));
  router.post("/", controller.registrar.bind(controller));
  return router;
}

export default crearVentaRouter;
