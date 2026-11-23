import type { EmpleadoRepositoryPort } from "../ports/empleado.repository.port";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";
import { Producto } from "../../core/entities/producto";

export interface OrdenRepositoryParaRepuestos {
  obtenerPorId(id: number): Promise<OrdenTrabajo | null>;
  guardar(
    orden: OrdenTrabajo,
    opciones?: { estadoEsperado?: EstadoOrden },
  ): Promise<number>;
}

export interface ProductoRepositoryParaRepuestos {
  obtenerPorCodigo(codigo: string): Promise<Producto | null>;
}

export class AgregarRepuestoUseCase {
  constructor(
    private readonly ordenTrabajoRepository: OrdenRepositoryParaRepuestos,
    private readonly productoRepository: ProductoRepositoryParaRepuestos,
    private readonly empleadoRepository: EmpleadoRepositoryPort,
  ) {}

  async ejecutar(
    idOrden: number,
    codigoProducto: string,
    cantidad: number,
    idEmpleado: number,
  ): Promise<OrdenTrabajo> {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new RangeError("La cantidad del repuesto debe ser un entero positivo.");
    }

    const empleado = await this.empleadoRepository.obtenerPorId(idEmpleado);
    if (!empleado) throw new Error(`No existe el empleado ${idEmpleado}.`);
    if (!empleado.esTecnico()) {
      throw new Error("Solo un empleado con rol técnico puede agregar repuestos a una orden.");
    }

    const orden = await this.ordenTrabajoRepository.obtenerPorId(idOrden);
    if (!orden) throw new Error(`No existe la orden de trabajo ${idOrden}.`);
    if (orden.estado !== EstadoOrden.EN_REPARACION) {
      throw new Error("Solo se pueden agregar repuestos a una orden en estado EN_REPARACION.");
    }

    const producto = await this.productoRepository.obtenerPorCodigo(codigoProducto);
    if (!producto) throw new Error(`Producto no encontrado: ${codigoProducto}.`);
    if (producto.stock < cantidad) {
      throw new Error(
        `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}.`,
      );
    }

    orden.agregarRepuesto(producto, cantidad);
    await this.ordenTrabajoRepository.guardar(orden, {
      estadoEsperado: EstadoOrden.EN_REPARACION,
    });
    return orden;
  }
}
