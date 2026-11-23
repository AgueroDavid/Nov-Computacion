import type { Pool } from "pg";
import { EstadoVenta, Venta } from "../../core/entities/venta";

/** Persiste ventas y su impacto en inventario dentro de una única transacción. */
export class VentaRepository {
  constructor(private readonly pool: Pool) {}

  async guardarVenta(venta: Venta): Promise<number> {
    if (venta.estado !== EstadoVenta.PAGADA) {
      throw new Error("Solo se pueden persistir ventas con el pago confirmado.");
    }

    const metodoPago = venta.metodoPago;
    if (!metodoPago) {
      throw new Error("La venta debe tener un método de pago para ser persistida.");
    }
    if (venta.detalles.length === 0) {
      throw new Error("No se puede persistir una venta sin detalles.");
    }

    const client = await this.pool.connect();
    let transactionStarted = false;
    let rollbackFailure: unknown;

    try {
      await client.query("BEGIN");
      transactionStarted = true;

      // nro_ticket es GENERATED ALWAYS: PostgreSQL genera el identificador y
      // ese valor se usa en todos los detalles de esta venta.
      const ventaResult = await client.query<{ nro_ticket: number }>(
        `INSERT INTO venta (
           fecha_hora,
           subtotal,
           total,
           metodo_pago,
           descuento,
           interes,
           id_empleado,
           id_cliente
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING nro_ticket`,
        [
          venta.fechaHora,
          venta.subtotal.enUnidades(),
          venta.total.enUnidades(),
          metodoPago,
          venta.descuento.enUnidades(),
          venta.interes.enUnidades(),
          venta.empleado.id,
          venta.cliente?.id ?? null,
        ],
      );

      const nroTicketPersistido = ventaResult.rows[0]?.nro_ticket;
      if (nroTicketPersistido === undefined) {
        throw new Error("PostgreSQL no devolvió el número de ticket generado.");
      }

      for (const detalle of venta.detalles) {
        // La venta puede dejar stock negativo (extensión 4a). La fila del
        // producto se actualiza dentro de la misma transacción que la venta.
        const stockResult = await client.query<{ stock: number }>(
          `UPDATE producto
           SET stock = stock - $1
           WHERE codigo_producto = $2
             AND activo = TRUE
           RETURNING stock`,
          [detalle.cantidad, detalle.codigoProducto],
        );

        if (stockResult.rowCount !== 1) {
          throw new Error(`No existe el producto ${detalle.codigoProducto}; la venta fue revertida.`);
        }

        await client.query(
          `INSERT INTO detalle_venta (
             nro_ticket,
             codigo_producto,
             cantidad,
             precio_unitario,
             subtotal
           )
           VALUES ($1, $2, $3, $4, $5)`,
          [
            nroTicketPersistido,
            detalle.codigoProducto,
            detalle.cantidad,
            detalle.precioUnitario.enUnidades(),
            detalle.subtotal.enUnidades(),
          ],
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;
      return nroTicketPersistido;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (rollbackError) {
          rollbackFailure = rollbackError;
        }
      }

      if (rollbackFailure !== undefined) {
        throw new AggregateError(
          [error, rollbackFailure],
          "Falló la persistencia de la venta y también su rollback.",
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
}
