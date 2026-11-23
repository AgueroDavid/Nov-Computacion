import type { Request, Response } from "express";
import {
  RegistrarOrdenUseCase,
  type RegistrarOrdenDTO,
} from "../../application/use-cases/registrar-orden.use-case";
import { CambiarEstadoOrdenUseCase } from "../../application/use-cases/cambiar-estado-orden.use-case";
import { AgregarRepuestoUseCase } from "../../application/use-cases/agregar-repuesto.use-case";
import { FinalizarOrdenUseCase } from "../../application/use-cases/finalizar-orden.use-case";
import { ListarOrdenesUseCase } from "../../application/use-cases/listar-ordenes.use-case";
import { EstadoOrden } from "../../core/entities/orden-trabajo";
import { MetodoPago } from "../../core/entities/venta";
import { AsignarTecnicoOrdenUseCase } from "../../application/use-cases/asignar-tecnico-orden.use-case";
import { ListarHistorialOrdenUseCase } from "../../application/use-cases/listar-historial-orden.use-case";
import { EntregarOrdenUseCase } from "../../application/use-cases/entregar-orden.use-case";
import { RegistrarDiagnosticoOrdenUseCase } from "../../application/use-cases/registrar-diagnostico-orden.use-case";

export class OrdenTrabajoController {
  constructor(
    private readonly registrarOrdenUseCase: RegistrarOrdenUseCase,
    private readonly cambiarEstadoOrdenUseCase: CambiarEstadoOrdenUseCase,
    private readonly agregarRepuestoUseCase: AgregarRepuestoUseCase,
    private readonly finalizarOrdenUseCase: FinalizarOrdenUseCase,
    private readonly listarOrdenesUseCase: ListarOrdenesUseCase,
    private readonly asignarTecnicoOrdenUseCase: AsignarTecnicoOrdenUseCase,
    private readonly listarHistorialOrdenUseCase: ListarHistorialOrdenUseCase,
    private readonly entregarOrdenUseCase: EntregarOrdenUseCase,
    private readonly registrarDiagnosticoOrdenUseCase: RegistrarDiagnosticoOrdenUseCase,
  ) {}

  async listar(_req: Request, res: Response): Promise<void> {
    try {
      const ordenes = await this.listarOrdenesUseCase.ejecutar();
      res.status(200).json(
        ordenes.map((orden) => ({
          nroOrden: orden.nroOrden,
          idCliente: orden.cliente.id,
          nombreCliente: `${orden.cliente.nombre} ${orden.cliente.apellido}`,
          dniCliente: orden.cliente.dni,
          telefonoCliente: orden.cliente.telefono,
          correoCliente: orden.cliente.correo,
          idTecnico: orden.tecnicoAsignado.id,
          nombreTecnico: `${orden.tecnicoAsignado.nombre} ${orden.tecnicoAsignado.apellido}`,
          equipo: orden.equipo,
          modelo: orden.modelo,
          fallaReportada: orden.fallaReportada,
          estado: orden.estado,
          costoTotal: orden.calcularCostoTotal(),
          costoManoObra: orden.costoManoObra,
          fechaCreacion: orden.fechaCreacion,
          fechaAproxSalida: orden.fechaAproxSalida,
          diagnostico: orden.diagnostico,
          presupuesto: orden.presupuesto,
          fechaEntrega: orden.fechaEntrega,
          metodoPagoEntrega: orden.metodoPagoEntrega,
          nroTicketVenta: orden.nroTicketVenta,
          idVendedorRegistro: orden.vendedorRegistro?.id ?? null,
          nombreVendedorRegistro: orden.vendedorRegistro
            ? `${orden.vendedorRegistro.nombre} ${orden.vendedorRegistro.apellido}`
            : null,
          idVendedorEntrega: orden.vendedorEntrega?.id ?? null,
          nombreVendedorEntrega: orden.vendedorEntrega
            ? `${orden.vendedorEntrega.nombre} ${orden.vendedorEntrega.apellido}`
            : null,
          repuestos: orden.repuestos.map((repuesto) => ({
            codigoProducto: repuesto.producto.codigo,
            nombreProducto: repuesto.producto.nombre,
            cantidad: repuesto.cantidad,
            precioUnitario: repuesto.producto.precioActual.enUnidades(),
            subtotal: repuesto.producto.precioActual.enUnidades() * repuesto.cantidad,
          })),
        })),
      );
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al listar las órdenes de trabajo.";
      res.status(500).json({ error: mensaje });
    }
  }

  async registrar(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as RegistrarOrdenDTO;
      const nroOrden = await this.registrarOrdenUseCase.ejecutar(dto);
      res.status(201).json({ nroOrden, estado: "PENDIENTE" });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar la orden de trabajo.";

      res.status(400).json({ error: mensaje });
    }
  }

  async actualizarEstado(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const nuevoEstado = req.body?.estado as EstadoOrden;
      const idEmpleado = req.body?.idEmpleado;
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (!Object.values(EstadoOrden).includes(nuevoEstado)) {
        throw new Error("El estado solicitado no es válido.");
      }
      if (nuevoEstado === EstadoOrden.ENTREGADO) {
        throw new Error("La entrega debe registrarse con el endpoint /entregar.");
      }
      if (nuevoEstado === EstadoOrden.FINALIZADO) {
        throw new Error(
          "La finalización debe registrarse con el endpoint /finalizar indicando el costo de mano de obra.",
        );
      }
      if (typeof idEmpleado !== "number" || !Number.isInteger(idEmpleado) || idEmpleado <= 0) {
        throw new Error("El empleado que realiza la operación no es válido.");
      }

      const orden = await this.cambiarEstadoOrdenUseCase.ejecutar(
        idOrden,
        nuevoEstado,
        idEmpleado,
      );
      res.status(200).json({ nroOrden: orden.nroOrden, estado: orden.estado });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al actualizar el estado de la orden.";
      res.status(400).json({ error: mensaje });
    }
  }

  async agregarRepuesto(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const { codigoProducto, cantidad, idEmpleado } = req.body as {
        codigoProducto: string;
        cantidad: number;
        idEmpleado: number;
      };
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (typeof idEmpleado !== "number" || !Number.isInteger(idEmpleado) || idEmpleado <= 0) {
        throw new Error("El técnico que realiza la operación no es válido.");
      }

      const orden = await this.agregarRepuestoUseCase.ejecutar(
        idOrden,
        codigoProducto,
        cantidad,
        idEmpleado,
      );
      res.status(200).json({
        nroOrden: orden.nroOrden,
        costoTotal: orden.calcularCostoTotal(),
        cantidadRepuestos: orden.repuestos.length,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al agregar el repuesto a la orden.";
      res.status(400).json({ error: mensaje });
    }
  }

  async registrarDiagnostico(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const diagnostico = req.body?.diagnostico;
      const presupuesto = req.body?.presupuesto;
      const idEmpleado = req.body?.idEmpleado;
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (typeof diagnostico !== "string" || !diagnostico.trim()) {
        throw new Error("El diagnóstico es obligatorio.");
      }
      if (typeof presupuesto !== "number" || !Number.isFinite(presupuesto) || presupuesto < 0) {
        throw new Error("El presupuesto debe ser un número no negativo.");
      }
      if (typeof idEmpleado !== "number" || !Number.isInteger(idEmpleado) || idEmpleado <= 0) {
        throw new Error("El técnico que realiza la operación no es válido.");
      }

      const orden = await this.registrarDiagnosticoOrdenUseCase.ejecutar(
        idOrden,
        diagnostico,
        presupuesto,
        idEmpleado,
      );
      res.status(200).json({
        nroOrden: orden.nroOrden,
        estado: orden.estado,
        diagnostico: orden.diagnostico,
        presupuesto: orden.presupuesto,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar el diagnóstico de la orden.";
      res.status(400).json({ error: mensaje });
    }
  }

  async finalizar(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const costoManoObra = req.body?.costoManoObra;
      const idEmpleado = req.body?.idEmpleado;
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (typeof costoManoObra !== "number" || !Number.isFinite(costoManoObra) || costoManoObra <= 0) {
        throw new Error("El costo de mano de obra debe ser un número mayor a cero.");
      }
      if (typeof idEmpleado !== "number" || !Number.isInteger(idEmpleado) || idEmpleado <= 0) {
        throw new Error("El técnico que realiza la operación no es válido.");
      }

      const orden = await this.finalizarOrdenUseCase.ejecutar(
        idOrden,
        costoManoObra,
        idEmpleado,
      );
      res.status(200).json({
        nroOrden: orden.nroOrden,
        estado: orden.estado,
        costoTotal: orden.calcularCostoTotal(),
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al finalizar la orden de trabajo.";
      res.status(400).json({ error: mensaje });
    }
  }

  async asignarTecnico(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const idTecnico = req.body?.idTecnico;
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (typeof idTecnico !== "number" || !Number.isInteger(idTecnico) || idTecnico <= 0) {
        throw new Error("El técnico seleccionado no es válido.");
      }

      const orden = await this.asignarTecnicoOrdenUseCase.ejecutar(idOrden, idTecnico);
      res.status(200).json({
        nroOrden: orden.nroOrden,
        idTecnico: orden.tecnicoAsignado.id,
        nombreTecnico: `${orden.tecnicoAsignado.nombre} ${orden.tecnicoAsignado.apellido}`,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "No se pudo asignar el técnico a la orden.";
      res.status(400).json({ error: mensaje });
    }
  }

  async entregar(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      const idVendedor = req.body?.idVendedor;
      const metodoPago = req.body?.metodoPago as MetodoPago;
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      if (typeof idVendedor !== "number" || !Number.isInteger(idVendedor) || idVendedor <= 0) {
        throw new Error("El vendedor que realiza la entrega no es válido.");
      }
      if (!Object.values(MetodoPago).includes(metodoPago)) {
        throw new Error("El método de pago informado no es válido.");
      }

      const orden = await this.entregarOrdenUseCase.ejecutar(idOrden, {
        idVendedor,
        metodoPago,
      });
      res.status(200).json({
        nroOrden: orden.nroOrden,
        estado: orden.estado,
        importeCobrado: orden.calcularCostoTotal(),
        metodoPago: orden.metodoPagoEntrega,
        idVendedor: orden.vendedorEntrega?.id,
        fechaEntrega: orden.fechaEntrega,
      });
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "Ocurrió un error al registrar la entrega y el cobro.";
      res.status(400).json({ error: mensaje });
    }
  }

  async historial(req: Request, res: Response): Promise<void> {
    try {
      const idOrden = Number(req.params.id);
      if (!Number.isInteger(idOrden) || idOrden <= 0) {
        throw new Error("El id de la orden debe ser un entero positivo.");
      }
      const historial = await this.listarHistorialOrdenUseCase.ejecutar(idOrden);
      res.status(200).json(historial.map((cambio) => ({
        id: cambio.id,
        idOrden: cambio.nroOrden,
        estado: cambio.estado,
        fecha: cambio.fechaCambio,
      })));
    } catch (error) {
      const mensaje = error instanceof Error
        ? error.message
        : "No se pudo consultar el historial de la orden.";
      res.status(400).json({ error: mensaje });
    }
  }
}
