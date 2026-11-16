import { Router, type Router as ExpressRouter } from "express";
import { OrdenTrabajoController } from "../controllers/orden-trabajo.controller";

export function crearOrdenTrabajoRouter(
  controller: OrdenTrabajoController,
): ExpressRouter {
  const router = Router();
  router.get("/", controller.listar.bind(controller));
  router.get("/:id/historial", controller.historial.bind(controller));
  router.patch("/:id/tecnico", controller.asignarTecnico.bind(controller));
  router.post("/", controller.registrar.bind(controller));
  router.patch("/:id/estado", controller.actualizarEstado.bind(controller));
  router.post("/:id/repuestos", controller.agregarRepuesto.bind(controller));
  router.patch("/:id/diagnostico", controller.registrarDiagnostico.bind(controller));
  router.post("/:id/finalizar", controller.finalizar.bind(controller));
  router.post("/:id/entregar", controller.entregar.bind(controller));
  return router;
}

export default crearOrdenTrabajoRouter;
