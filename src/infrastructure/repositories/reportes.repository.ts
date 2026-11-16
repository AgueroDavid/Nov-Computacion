import type { Pool } from "pg";
import type {
  ProductoMasVendidoReporte,
  TrabajoTecnicoReporte,
  VentasDiaReporte,
} from "../../application/use-cases/consultar-reportes.use-case";

type NumeroPostgres = number | string;

interface VentasDiaRow {
  fecha: string;
  cantidad_ventas: NumeroPostgres;
  total: NumeroPostgres;
  efectivo: NumeroPostgres;
  tarjeta_credito: NumeroPostgres;
  transferencia: NumeroPostgres;
}

interface ProductoMasVendidoRow {
  codigo_producto: string;
  codigo_barras: string;
  nombre: string;
  cantidad_vendida: NumeroPostgres;
  importe_vendido: NumeroPostgres;
}

interface TrabajoTecnicoRow {
  id_empleado: number;
  nombre: string;
  apellido: string;
  total_ordenes: NumeroPostgres;
  pendientes: NumeroPostgres;
  en_reparacion: NumeroPostgres;
  finalizadas: NumeroPostgres;
  entregadas: NumeroPostgres;
  importe_total: NumeroPostgres;
}

export class ReportesRepository {
  constructor(private readonly pool: Pool) {}

  async ventasDelDia(): Promise<VentasDiaReporte> {
    const result = await this.pool.query<VentasDiaRow>(
      `WITH ventas AS (
         SELECT total, metodo_pago
         FROM venta
         WHERE fecha_hora >= CURRENT_DATE::TIMESTAMPTZ
           AND fecha_hora < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMPTZ
       ),
       cobros_tecnicos AS (
         SELECT COALESCE(o.importe_total, c.monto) AS total, c.metodo_pago
         FROM orden_trabajo o
         INNER JOIN cobro_orden c ON c.nro_orden = o.nro_orden
         WHERE o.estado_actual = 'ENTREGADO'
           AND o.fecha_entrega >= CURRENT_DATE::TIMESTAMPTZ
           AND o.fecha_entrega < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMPTZ
       ),
       ingresos AS (
         SELECT total, metodo_pago FROM ventas
         UNION ALL
         SELECT total, metodo_pago FROM cobros_tecnicos
       )
       SELECT
         CURRENT_DATE::TEXT AS fecha,
         (SELECT COUNT(*) FROM ventas)::INTEGER AS cantidad_ventas,
         COALESCE(SUM(total), 0)::NUMERIC AS total,
         COALESCE(SUM(total) FILTER (WHERE metodo_pago = 'EFECTIVO'), 0)::NUMERIC AS efectivo,
         COALESCE(SUM(total) FILTER (WHERE metodo_pago = 'TARJETA_CREDITO'), 0)::NUMERIC AS tarjeta_credito,
         COALESCE(SUM(total) FILTER (WHERE metodo_pago = 'TRANSFERENCIA'), 0)::NUMERIC AS transferencia
       FROM ingresos`,
    );
    const row = result.rows[0];
    if (!row) throw new Error("No se pudo calcular el reporte diario de ventas.");

    return {
      fecha: row.fecha,
      cantidadVentas: Number(row.cantidad_ventas),
      total: Number(row.total),
      efectivo: Number(row.efectivo),
      tarjetaCredito: Number(row.tarjeta_credito),
      transferencia: Number(row.transferencia),
    };
  }

  async productosMasVendidos(limite = 10): Promise<ProductoMasVendidoReporte[]> {
    const result = await this.pool.query<ProductoMasVendidoRow>(
      `SELECT
         p.codigo_producto,
         p.codigo_barras,
         p.nombre,
         SUM(d.cantidad)::INTEGER AS cantidad_vendida,
         SUM(d.subtotal)::NUMERIC AS importe_vendido
       FROM detalle_venta d
       INNER JOIN venta v ON v.nro_ticket = d.nro_ticket
       INNER JOIN producto p ON p.codigo_producto = d.codigo_producto
       GROUP BY p.codigo_producto, p.codigo_barras, p.nombre
       ORDER BY cantidad_vendida DESC, importe_vendido DESC
       LIMIT $1`,
      [limite],
    );

    return result.rows.map((row) => ({
      codigoProducto: row.codigo_producto,
      codigoBarras: row.codigo_barras,
      nombre: row.nombre,
      cantidadVendida: Number(row.cantidad_vendida),
      importeVendido: Number(row.importe_vendido),
    }));
  }

  async trabajosTecnicos(): Promise<TrabajoTecnicoReporte[]> {
    const result = await this.pool.query<TrabajoTecnicoRow>(
      `SELECT
         e.id_empleado,
         e.nombre,
         e.apellido,
         COUNT(o.nro_orden)::INTEGER AS total_ordenes,
         COUNT(o.nro_orden) FILTER (WHERE o.estado_actual = 'PENDIENTE')::INTEGER AS pendientes,
         COUNT(o.nro_orden) FILTER (WHERE o.estado_actual = 'EN_REPARACION')::INTEGER AS en_reparacion,
         COUNT(o.nro_orden) FILTER (WHERE o.estado_actual = 'FINALIZADO')::INTEGER AS finalizadas,
         COUNT(o.nro_orden) FILTER (WHERE o.estado_actual = 'ENTREGADO')::INTEGER AS entregadas,
         COALESCE(SUM(o.importe_total), 0)::NUMERIC AS importe_total
       FROM empleado e
       LEFT JOIN orden_trabajo o ON o.id_tecnico = e.id_empleado
       WHERE e.rol = 'TECNICO'
       GROUP BY e.id_empleado, e.nombre, e.apellido
       ORDER BY e.apellido, e.nombre`,
    );

    return result.rows.map((row) => ({
      idEmpleado: row.id_empleado,
      nombre: row.nombre,
      apellido: row.apellido,
      totalOrdenes: Number(row.total_ordenes),
      pendientes: Number(row.pendientes),
      enReparacion: Number(row.en_reparacion),
      finalizadas: Number(row.finalizadas),
      entregadas: Number(row.entregadas),
      importeTotal: Number(row.importe_total),
    }));
  }
}
