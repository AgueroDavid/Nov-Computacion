import { Router, type Router as ExpressRouter } from "express";
import { EmpleadoController } from "../controllers/empleado.controller";

export function crearEmpleadoRouter(controller: EmpleadoController): ExpressRouter {
  const router = Router();
  router.get("/", controller.listar.bind(controller));
  router.post("/", controller.crear.bind(controller));
  router.put("/:id", controller.actualizar.bind(controller));
  router.delete("/:id", controller.eliminar.bind(controller));
  return router;
}
