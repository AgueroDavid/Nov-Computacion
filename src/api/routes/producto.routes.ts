import { Router, type Router as ExpressRouter } from "express";
import { ProductoController } from "../controllers/producto.controller";

export function crearProductoRouter(controller: ProductoController): ExpressRouter {
  const router = Router();
  router.get("/", controller.listar.bind(controller));
  router.post("/", controller.crear.bind(controller));
  router.put("/:id", controller.actualizar.bind(controller));
  router.patch("/:id/stock", controller.ingresarStock.bind(controller));
  router.patch("/:id/restaurar", controller.restaurar.bind(controller));
  router.delete("/:id", controller.eliminar.bind(controller));
  router.get("/:codigo", controller.obtenerPorCodigo.bind(controller));
  return router;
}

export default crearProductoRouter;
