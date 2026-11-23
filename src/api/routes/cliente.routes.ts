import { Router, type Router as ExpressRouter } from "express";
import { ClienteController } from "../controllers/cliente.controller";

export function crearClienteRouter(controller: ClienteController): ExpressRouter {
  const router = Router();
  router.get("/buscar", controller.buscar.bind(controller));
  router.post("/", controller.crear.bind(controller));
  router.put("/:id", controller.actualizar.bind(controller));
  return router;
}

export default crearClienteRouter;
