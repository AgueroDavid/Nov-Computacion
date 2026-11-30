import type { Pool, PoolClient } from "pg";
import { Cliente } from "../../core/entities/cliente";
import { Empleado, RolEmpleado } from "../../core/entities/empleado";
import { EstadoOrden, OrdenTrabajo } from "../../core/entities/orden-trabajo";
import { Producto } from "../../core/entities/producto";
import { Dinero } from "../../core/shared/dinero";
import { HistorialEstado } from "../../core/entities/historial-estado";
import { MetodoPago } from "../../core/entities/venta";

interface OrdenTrabajoRow {
  nro_orden: number;
  fecha_recepcion: Date;
  fecha_aprox_salida: Date | null;
  equipo: string;
  modelo: string;
  falla_reportada: string;
  diagnostico: string | null;
  presupuesto: string | number | null;
  costo_mano_obra: string | number;
  importe_total: string | number | null;
  estado_actual: string;
  fecha_entrega: Date | null;
  nro_ticket_venta: number | null;
  metodo_pago_entrega: string | null;
  id_cliente: number;
  dni: string;
  nombre_cliente: string;
  apellido: string;
  direccion: string;
  telefono: string;
  codigo_postal: string;
  correo_cliente: string | null;
  id_tecnico: number;
  nombre_tecnico: string;
  apellido_tecnico: string;
  rol_tecnico: string;
  id_vendedor_registro: number | null;
  nombre_vendedor_registro: string | null;
  apellido_vendedor_registro: string | null;
  rol_vendedor_registro: string | null;
  id_vendedor_entrega: number | null;
  nombre_vendedor_entrega: string | null;
  apellido_vendedor_entrega: string | null;
  rol_vendedor_entrega: string | null;
  id_repuesto_utilizado: number | null;
  codigo_producto: string | null;
  codigo_barras_producto: string | null;
  cantidad: number | null;
  precio_unitario: string | number | null;
  nombre_producto: string | null;
  stock_producto: number | null;
}

interface RepuestoPersistidoRow {
  codigo_producto: string;
  cantidad: number | string;
}

export interface GuardarOrdenOpciones {
  estadoEsperado?: EstadoOrden;
}

const SELECT_ORDENES_CON_DETALLES = `SELECT
  ot.nro_orden,
  ot.fecha_recepcion,
  ot.fecha_aprox_salida,
  ot.equipo,
  ot.modelo,
  ot.falla_reportada,
  ot.diagnostico,
  ot.presupuesto,
  ot.costo_mano_obra,
  ot.importe_total,
  ot.estado_actual,
  ot.fecha_entrega,
  ot.nro_ticket_venta,
  co.metodo_pago AS metodo_pago_entrega,
  c.id_cliente,
  c.dni,
  c.nombre AS nombre_cliente,
  c.apellido,
  c.direccion,
  c.telefono,
  c.codigo_postal,
  c.correo AS correo_cliente,
  e.id_empleado AS id_tecnico,
  e.nombre AS nombre_tecnico,
  e.apellido AS apellido_tecnico,
  e.rol AS rol_tecnico,
  vr.id_empleado AS id_vendedor_registro,
  vr.nombre AS nombre_vendedor_registro,
  vr.apellido AS apellido_vendedor_registro,
  vr.rol AS rol_vendedor_registro,
  ve.id_empleado AS id_vendedor_entrega,
  ve.nombre AS nombre_vendedor_entrega,
  ve.apellido AS apellido_vendedor_entrega,
  ve.rol AS rol_vendedor_entrega,
  ru.id_repuesto_utilizado,
  ru.codigo_producto,
  p.codigo_barras AS codigo_barras_producto,
  ru.cantidad,
  ru.precio_unitario,
  p.nombre AS nombre_producto,
  p.stock AS stock_producto
FROM orden_trabajo ot
INNER JOIN cliente c ON c.id_cliente = ot.id_cliente
INNER JOIN empleado e ON e.id_empleado = ot.id_tecnico
LEFT JOIN empleado vr ON vr.id_empleado = ot.id_vendedor_registro
LEFT JOIN empleado ve ON ve.id_empleado = ot.id_vendedor_entrega
LEFT JOIN cobro_orden co ON co.nro_orden = ot.nro_orden
LEFT JOIN repuesto_utilizado ru ON ru.nro_orden = ot.nro_orden
LEFT JOIN producto p ON p.codigo_producto = ru.codigo_producto`;

/** Repositorio PostgreSQL del agregado OrdenTrabajo. */
export class OrdenTrabajoRepository {
  constructor(private readonly pool: Pool) {}

  /** Inserta una orden nueva o actualiza una ya persistida, transaccionalmente. */
  async guardar(
    orden: OrdenTrabajo,
    opciones: GuardarOrdenOpciones = {},
  ): Promise<number> {
    const idCliente = orden.cliente.id;
    if (idCliente === null) {
      throw new Error("No se puede guardar una orden sin un cliente persistido.");
    }

    const client = await this.pool.connect();
    let transactionStarted = false;
    let rollbackFailure: unknown;
    let idOrden: number;
    let estadoAnterior: EstadoOrden | undefined;
    const esNueva = orden.nroOrden === null;

    try {
      await client.query("BEGIN");
      transactionStarted = true;

      if (orden.nroOrden === null) {
        const insertResult = await client.query<{ nro_orden: number }>(
         `INSERT INTO orden_trabajo (
             fecha_recepcion,
             fecha_aprox_salida,
             equipo,
             modelo,
             falla_reportada,
             diagnostico,
             presupuesto,
             costo_mano_obra,
             importe_total,
             estado_actual,
             id_cliente,
             id_tecnico,
             id_vendedor_registro,
             nro_ticket_venta
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           RETURNING nro_orden`,
          [
            orden.fechaCreacion,
            orden.fechaAproxSalida,
            orden.equipo,
            orden.modelo,
            orden.fallaReportada,
            orden.diagnostico,
            orden.presupuesto,
            orden.costoManoObra,
            orden.calcularCostoTotal(),
            orden.estado,
            idCliente,
            orden.tecnicoAsignado.id,
            orden.vendedorRegistro?.id ?? null,
            orden.nroTicketVenta,
          ],
        );

        const idGenerado = insertResult.rows[0]?.nro_orden;
        if (idGenerado === undefined) {
          throw new Error("PostgreSQL no devolvió el número de orden generado.");
        }
        idOrden = idGenerado;

        await client.query(
          `INSERT INTO historial_estados_orden (id_orden, estado, fecha)
           VALUES ($1, $2, $3)`,
          [idOrden, orden.estado, orden.fechaCreacion],
        );
      } else {
        idOrden = orden.nroOrden;
        const current = await client.query<{ estado_actual: string }>(
          `SELECT estado_actual
           FROM orden_trabajo
           WHERE nro_orden = $1
           FOR UPDATE`,
          [idOrden],
        );
        const estadoActualPersistido = current.rows[0]?.estado_actual;
        if (!estadoActualPersistido) {
          throw new Error(`No existe la orden de trabajo ${idOrden}.`);
        }
        estadoAnterior = estadoActualPersistido as EstadoOrden;

        if (
          opciones.estadoEsperado !== undefined &&
          estadoAnterior !== opciones.estadoEsperado
        ) {
          throw new Error(
            `La orden ${idOrden} debe estar en estado ${opciones.estadoEsperado} ` +
              `para realizar esta operación.`,
          );
        }
        if (estadoAnterior === EstadoOrden.FINALIZADO) {
          throw new Error("La orden está cerrada y no admite modificaciones.");
        }

        await client.query(
           `UPDATE orden_trabajo
           SET fecha_recepcion = $1,
               fecha_aprox_salida = $2,
               equipo = $3,
               modelo = $4,
               falla_reportada = $5,
               diagnostico = $6,
               presupuesto = $7,
               costo_mano_obra = $8,
               importe_total = $9,
               estado_actual = $10,
               id_cliente = $11,
               id_tecnico = $12,
               id_vendedor_registro = COALESCE($13, id_vendedor_registro),
               nro_ticket_venta = COALESCE($14, nro_ticket_venta)
           WHERE nro_orden = $15`,
          [
            orden.fechaCreacion,
            orden.fechaAproxSalida,
            orden.equipo,
            orden.modelo,
            orden.fallaReportada,
            orden.diagnostico,
            orden.presupuesto,
            orden.costoManoObra,
            orden.calcularCostoTotal(),
            orden.estado,
            idCliente,
            orden.tecnicoAsignado.id,
            orden.vendedorRegistro?.id ?? null,
            orden.nroTicketVenta,
            idOrden,
          ],
        );

        if (estadoAnterior !== orden.estado) {
          await client.query(
            `INSERT INTO historial_estados_orden (id_orden, estado, fecha)
             VALUES ($1, $2, CURRENT_TIMESTAMP)`,
            [idOrden, orden.estado],
          );
        }
      }

      await this.persistirRepuestosNuevos(client, idOrden, orden);

      await client.query("COMMIT");
      transactionStarted = false;

      if (esNueva) orden.asignarNumeroOrden(idOrden);
      return idOrden;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (errorRollback) {
          rollbackFailure = errorRollback;
        }
      }

      if (rollbackFailure !== undefined) {
        throw new AggregateError(
          [error, rollbackFailure],
          "Falló el guardado de la orden y también su rollback.",
        );
      }

      throw error;
    } finally {
      if (rollbackFailure instanceof Error) {
        client.release(rollbackFailure);
      } else if (rollbackFailure !== undefined) {
        client.release(new Error(String(rollbackFailure)));
      } else {
        client.release();
      }
    }
  }

  /** Compatibilidad con el nombre utilizado inicialmente por el test de integración. */
  async guardarOrden(orden: OrdenTrabajo): Promise<number> {
    return this.guardar(orden);
  }

  /**
   * Registra entrega y cobro en una única transacción SQL manteniendo el estado FINALIZADO.
   * El bloqueo FOR UPDATE + verificación de fecha_entrega y cobro_orden impiden doble cobro.
   */
  async guardarEntrega(orden: OrdenTrabajo, metodoPago: MetodoPago): Promise<void> {
    const idOrden = orden.nroOrden;
    if (idOrden === null) {
      throw new Error("No se puede entregar una orden que aún no fue persistida.");
    }

    const vendedor = orden.vendedorEntrega;
    if (!vendedor) {
      throw new Error("La entrega requiere un vendedor responsable.");
    }
    if (!vendedor.esVendedor()) {
      throw new Error("Solo un empleado con rol vendedor puede registrar la entrega y el cobro.");
    }
    if (!Object.values(MetodoPago).includes(metodoPago)) {
      throw new Error(`Método de pago no soportado: ${metodoPago}.`);
    }

    const importe = orden.calcularCostoTotal();
    const client = await this.pool.connect();
    let transactionStarted = false;
    let rollbackFailure: unknown;

    try {
      await client.query("BEGIN");
      transactionStarted = true;

      const current = await client.query<{
        estado_actual: string;
        fecha_entrega: Date | null;
      }>(
        `SELECT estado_actual, fecha_entrega
         FROM orden_trabajo
         WHERE nro_orden = $1
         FOR UPDATE`,
        [idOrden],
      );
      const filaActual = current.rows[0];
      if (!filaActual) {
        throw new Error(`No existe la orden de trabajo ${idOrden}.`);
      }
      if (filaActual.estado_actual !== EstadoOrden.FINALIZADO) {
        throw new Error("Solo se puede entregar una orden en estado FINALIZADO.");
      }
      if (filaActual.fecha_entrega !== null) {
        throw new Error("La orden ya fue entregada y cobrada.");
      }

      const cobroExistente = await client.query<{ id_cobro: number }>(
        `SELECT id_cobro FROM cobro_orden WHERE nro_orden = $1`,
        [idOrden],
      );
      if (cobroExistente.rows.length > 0) {
        throw new Error("La orden ya fue entregada y cobrada.");
      }

      const vendedorPersistido = await client.query<{ rol: string }>(
        `SELECT rol FROM empleado WHERE id_empleado = $1 AND activo = TRUE`,
        [vendedor.id],
      );
      if (vendedorPersistido.rows[0]?.rol !== RolEmpleado.VENDEDOR) {
        throw new Error(
          "Solo un empleado con rol vendedor puede registrar la entrega y el cobro.",
        );
      }

      const updateResult = await client.query(
        `UPDATE orden_trabajo
         SET importe_total = $1,
             id_vendedor_entrega = $2,
             fecha_entrega = CURRENT_TIMESTAMP
         WHERE nro_orden = $3
           AND estado_actual = $4
           AND fecha_entrega IS NULL`,
        [importe, vendedor.id, idOrden, EstadoOrden.FINALIZADO],
      );
      if (updateResult.rowCount !== 1) {
        throw new Error("La orden ya fue entregada y cobrada.");
      }

      await client.query(
        `INSERT INTO cobro_orden (nro_orden, id_vendedor, monto, metodo_pago)
         VALUES ($1, $2, $3, $4)`,
        [idOrden, vendedor.id, importe, metodoPago],
      );

      await client.query("COMMIT");
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (errorRollback) {
          rollbackFailure = errorRollback;
        }
      }

      if (rollbackFailure !== undefined) {
        throw new AggregateError(
          [error, rollbackFailure],
          "Falló el registro de entrega y también su rollback.",
        );
      }

      throw error;
    } finally {
      if (rollbackFailure instanceof Error) {
        client.release(rollbackFailure);
      } else if (rollbackFailure !== undefined) {
        client.release(new Error(String(rollbackFailure)));
      } else {
        client.release();
      }
    }
  }

  async obtenerPorId(id: number): Promise<OrdenTrabajo | null> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new RangeError("El número de orden debe ser un entero positivo.");
    }

    const result = await this.pool.query<OrdenTrabajoRow>(
      `${SELECT_ORDENES_CON_DETALLES}
       WHERE ot.nro_orden = $1
       ORDER BY ru.id_repuesto_utilizado`,
      [id],
    );

    return this.hidratarOrdenes(result.rows)[0] ?? null;
  }

  async obtenerTodas(): Promise<OrdenTrabajo[]> {
    const result = await this.pool.query<OrdenTrabajoRow>(
      `${SELECT_ORDENES_CON_DETALLES}
       ORDER BY ot.fecha_recepcion DESC, ot.nro_orden DESC, ru.id_repuesto_utilizado`,
    );

    return this.hidratarOrdenes(result.rows);
  }

  async obtenerHistorial(idOrden: number): Promise<HistorialEstado[]> {
    if (!Number.isInteger(idOrden) || idOrden <= 0) {
      throw new RangeError("El número de orden debe ser un entero positivo.");
    }

    const result = await this.pool.query<{
      id_historial: number;
      estado: string;
      fecha: Date;
    }>(
      `SELECT id_historial, estado, fecha
       FROM historial_estados_orden
       WHERE id_orden = $1
       ORDER BY fecha, id_historial`,
      [idOrden],
    );

    return result.rows.map((row) => new HistorialEstado(
      row.id_historial,
      idOrden,
      row.estado as EstadoOrden,
      row.fecha,
    ));
  }

  private hidratarOrdenes(rows: OrdenTrabajoRow[]): OrdenTrabajo[] {
    const filasPorOrden = new Map<number, OrdenTrabajoRow[]>();
    for (const row of rows) {
      const filas = filasPorOrden.get(row.nro_orden) ?? [];
      filas.push(row);
      filasPorOrden.set(row.nro_orden, filas);
    }

    return [...filasPorOrden.values()].map((filas) => this.hidratarOrden(filas));
  }

  private hidratarOrden(rows: OrdenTrabajoRow[]): OrdenTrabajo {
    const row = rows[0];
    if (!row) throw new Error("No hay filas para reconstruir la orden de trabajo.");

    const rolTecnico = row.rol_tecnico as RolEmpleado;
    if (!Object.values(RolEmpleado).includes(rolTecnico)) {
      throw new Error(`Rol de empleado inválido en la orden ${row.nro_orden}.`);
    }

    const cliente = new Cliente(row.id_cliente, {
      dni: row.dni,
      nombre: row.nombre_cliente,
      apellido: row.apellido,
      direccion: row.direccion,
      telefono: row.telefono,
      codigoPostal: row.codigo_postal,
      correo: row.correo_cliente,
    });
    const tecnico = new Empleado(
      row.id_tecnico,
      row.nombre_tecnico,
      row.apellido_tecnico,
      rolTecnico,
    );
    const vendedorRegistro = this.reconstruirVendedor(
      row.id_vendedor_registro,
      row.nombre_vendedor_registro,
      row.apellido_vendedor_registro,
      row.rol_vendedor_registro,
    );
    const fechaAproxSalida = row.fecha_aprox_salida === null
      ? null
      : new Date(row.fecha_aprox_salida);
    const orden = new OrdenTrabajo(
      cliente,
      tecnico,
      row.equipo,
      row.modelo,
      row.falla_reportada,
      row.fecha_recepcion,
      row.nro_orden,
      vendedorRegistro,
      fechaAproxSalida,
    );

    orden.costoManoObra = Number(row.costo_mano_obra);
    this.restaurarEstado(orden, row.estado_actual);

    const vendedorEntrega = this.reconstruirVendedor(
      row.id_vendedor_entrega,
      row.nombre_vendedor_entrega,
      row.apellido_vendedor_entrega,
      row.rol_vendedor_entrega,
    );
    const metodoPagoEntrega = row.metodo_pago_entrega as MetodoPago | null;
    orden.restaurarDatosPersistidos({
      diagnostico: row.diagnostico,
      presupuesto: row.presupuesto === null ? null : Number(row.presupuesto),
      vendedorEntrega,
      metodoPagoEntrega,
      fechaEntrega: row.fecha_entrega === null ? null : new Date(row.fecha_entrega),
      nroTicketVenta: row.nro_ticket_venta,
    });

    for (const repuestoRow of rows) {
      if (
        repuestoRow.id_repuesto_utilizado === null ||
        repuestoRow.codigo_producto === null ||
        repuestoRow.codigo_barras_producto === null ||
        repuestoRow.cantidad === null ||
        repuestoRow.precio_unitario === null ||
        repuestoRow.nombre_producto === null ||
        repuestoRow.stock_producto === null
      ) {
        continue;
      }

      const producto = new Producto(
        repuestoRow.codigo_producto,
        repuestoRow.nombre_producto,
        Dinero.desdeUnidades(Number(repuestoRow.precio_unitario)),
        repuestoRow.stock_producto,
        repuestoRow.codigo_barras_producto,
      );
      orden.restaurarRepuesto(producto, repuestoRow.cantidad);
    }

    if (row.importe_total !== null) {
      const totalCalculado = orden.calcularCostoTotal();
      if (Math.round(totalCalculado * 100) !== Math.round(Number(row.importe_total) * 100)) {
        throw new Error(`El total persistido de la orden ${row.nro_orden} no coincide con sus costos.`);
      }
    }

    return orden;
  }

  private async persistirRepuestosNuevos(
    client: PoolClient,
    idOrden: number,
    orden: OrdenTrabajo,
  ): Promise<void> {
    const persistidos = await client.query<RepuestoPersistidoRow>(
      `SELECT codigo_producto, SUM(cantidad)::INTEGER AS cantidad
       FROM repuesto_utilizado
       WHERE nro_orden = $1
       GROUP BY codigo_producto`,
      [idOrden],
    );
    const cantidadesPersistidas = new Map(
      persistidos.rows.map((row) => [row.codigo_producto, Number(row.cantidad)]),
    );
    const cantidadesActuales = new Map<string, number>();

    for (const repuesto of orden.repuestos) {
      cantidadesActuales.set(
        repuesto.producto.codigo,
        (cantidadesActuales.get(repuesto.producto.codigo) ?? 0) + repuesto.cantidad,
      );
    }

    for (const [codigo, cantidadPersistida] of cantidadesPersistidas) {
      if (!cantidadesActuales.has(codigo)) {
        throw new Error("No se permite eliminar repuestos ya persistidos de una orden.");
      }
      if (cantidadesActuales.get(codigo)! < cantidadPersistida) {
        throw new Error("No se permite reducir la cantidad de repuestos ya persistidos.");
      }
    }

    for (const [codigo, cantidadActual] of cantidadesActuales) {
      const cantidadPersistida = cantidadesPersistidas.get(codigo) ?? 0;
      const cantidadNueva = cantidadActual - cantidadPersistida;
      if (cantidadNueva === 0) continue;

      const repuesto = [...orden.repuestos]
        .reverse()
        .find((item) => item.producto.codigo === codigo);
      if (!repuesto) continue;

      await client.query(
        `INSERT INTO repuesto_utilizado (
           nro_orden,
           codigo_producto,
           cantidad,
           precio_unitario
         )
         VALUES ($1, $2, $3, $4)`,
        [
          idOrden,
          codigo,
          cantidadNueva,
          repuesto.producto.precioActual.enUnidades(),
        ],
      );

      const stockResult = await client.query<{ stock: number }>(
        `UPDATE producto
         SET stock = stock - $1
         WHERE codigo_producto = $2
           AND activo = TRUE
           AND stock >= $1
         RETURNING stock`,
        [cantidadNueva, codigo],
      );

      if (stockResult.rowCount !== 1) {
        throw new Error(
          `No se pudo descontar el repuesto ${codigo}: ` +
            "el producto no existe o no tiene stock suficiente.",
        );
      }
    }
  }

  private reconstruirVendedor(
    id: number | null,
    nombre: string | null,
    apellido: string | null,
    rol: string | null,
  ): Empleado | null {
    if (id === null || nombre === null || apellido === null || rol === null) {
      return null;
    }
    if (rol !== RolEmpleado.VENDEDOR) {
      throw new Error(`El empleado ${id} asociado a la orden no tiene rol VENDEDOR.`);
    }
    return new Empleado(id, nombre, apellido, RolEmpleado.VENDEDOR);
  }

  private restaurarEstado(orden: OrdenTrabajo, estadoPersistido: string): void {
    const estado = estadoPersistido as EstadoOrden;
    if (!Object.values(EstadoOrden).includes(estado)) {
      throw new Error(`Estado persistido no reconocido: ${estadoPersistido}.`);
    }

    const camino: Record<EstadoOrden, EstadoOrden[]> = {
      [EstadoOrden.PENDIENTE]: [],
      [EstadoOrden.EN_REPARACION]: [EstadoOrden.EN_REPARACION],
      [EstadoOrden.FINALIZADO]: [EstadoOrden.EN_REPARACION, EstadoOrden.FINALIZADO],
    };

    for (const siguienteEstado of camino[estado]) {
      orden.cambiarEstado(siguienteEstado);
    }
  }
}
