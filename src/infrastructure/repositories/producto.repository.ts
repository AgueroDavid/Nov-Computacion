import type { Pool } from "pg";
import { Producto } from "../../core/entities/producto";
import { Dinero } from "../../core/shared/dinero";
import type { ResultadoCreacionProducto } from "../../application/use-cases/crear-producto.use-case";

interface ProductoRow {
  codigo_producto: string;
  codigo_barras: string;
  nombre: string;
  precio: string | number;
  stock: number;
  activo: boolean;
}

export interface DatosActualizacionProducto {
  codigo: string;
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
}

const SELECT_PRODUCTO = `SELECT codigo_producto, codigo_barras, nombre, precio, stock, activo
FROM producto`;

function hidratarProducto(row: ProductoRow): Producto {
  return new Producto(
    row.codigo_producto,
    row.nombre,
    Dinero.desdeUnidades(Number(row.precio)),
    row.stock,
    row.codigo_barras,
    row.activo,
  );
}

function mensajeDeBaseDeDatos(error: unknown): Error {
  if (typeof error === "object" && error !== null && "code" in error) {
    const codigo = (error as { code?: string }).code;
    if (codigo === "23505") {
      return new Error("Ya existe un producto con ese código o código de barras.");
    }
    if (codigo === "23503") {
      return new Error(
        "No se puede modificar el código porque el producto ya tiene ventas o repuestos asociados.",
      );
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}

export class ProductoRepository {
  constructor(private readonly pool: Pool) {}

  async obtenerPorCodigo(codigo: string): Promise<Producto | null> {
    if (!codigo.trim()) {
      throw new Error("El código del producto es obligatorio.");
    }

    const result = await this.pool.query<ProductoRow>(
      `${SELECT_PRODUCTO}
       WHERE (codigo_producto = $1 OR codigo_barras = $1)
         AND activo = TRUE
       ORDER BY (codigo_producto = $1) DESC
       LIMIT 1`,
      [codigo],
    );
    const row = result.rows[0];
    if (!row) return null;

    return hidratarProducto(row);
  }

  async listar(termino = ""): Promise<Producto[]> {
    const busqueda = termino.trim();
    const result = await this.pool.query<ProductoRow>(
      `${SELECT_PRODUCTO}
       WHERE activo = TRUE
         AND ($1 = ''
              OR codigo_producto ILIKE $2
              OR codigo_barras ILIKE $2
              OR nombre ILIKE $2)
       ORDER BY codigo_producto ASC`,
      [busqueda, `%${busqueda}%`],
    );

    return result.rows.map(hidratarProducto);
  }

  async crear(producto: Producto): Promise<ResultadoCreacionProducto> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const existentes = await client.query<ProductoRow>(
        `${SELECT_PRODUCTO}
         WHERE codigo_producto = $1 OR codigo_barras = $2
         FOR UPDATE`,
        [producto.codigo, producto.codigoBarras],
      );

      if (existentes.rows.some((row) => row.activo)) {
        throw new Error("Ya existe un producto con ese código o código de barras.");
      }
      if (existentes.rows.length > 1) {
        throw new Error(
          "Existen varios productos dados de baja con ese código o código de barras; no se puede reactivar automáticamente.",
        );
      }

      const existente = existentes.rows[0];
      if (existente) {
        const result = await client.query<ProductoRow>(
          `UPDATE producto
           SET codigo_producto = $2,
               codigo_barras = $3,
               nombre = $4,
               precio = $5,
               stock = $6,
               activo = TRUE
           WHERE codigo_producto = $1
           RETURNING codigo_producto, codigo_barras, nombre, precio, stock, activo`,
          [
            existente.codigo_producto,
            producto.codigo,
            producto.codigoBarras,
            producto.nombre,
            producto.precioActual.enUnidades(),
            producto.stock,
          ],
        );
        const row = result.rows[0];
        if (!row) throw new Error("PostgreSQL no devolvió el producto reactivado.");

        await client.query("COMMIT");
        return { producto: hidratarProducto(row), reactivado: true };
      }

      const result = await client.query<ProductoRow>(
        `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING codigo_producto, codigo_barras, nombre, precio, stock, activo`,
        [
          producto.codigo,
          producto.codigoBarras,
          producto.nombre,
          producto.precioActual.enUnidades(),
          producto.stock,
        ],
      );
      const row = result.rows[0];
      if (!row) throw new Error("PostgreSQL no devolvió el producto creado.");

      await client.query("COMMIT");
      return { producto: hidratarProducto(row), reactivado: false };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw mensajeDeBaseDeDatos(error);
    } finally {
      client.release();
    }
  }

  async actualizar(
    codigoActual: string,
    datos: DatosActualizacionProducto,
  ): Promise<Producto | null> {
    try {
      const result = await this.pool.query<ProductoRow>(
        `UPDATE producto
         SET codigo_producto = $2,
             codigo_barras = $3,
             nombre = $4,
             precio = $5
         WHERE codigo_producto = $1
           AND activo = TRUE
         RETURNING codigo_producto, codigo_barras, nombre, precio, stock, activo`,
        [
          codigoActual,
          datos.codigo,
          datos.codigoBarras,
          datos.nombre,
          datos.precioUnitario,
        ],
      );
      const row = result.rows[0];
      return row ? hidratarProducto(row) : null;
    } catch (error) {
      throw mensajeDeBaseDeDatos(error);
    }
  }

  async ingresarStock(codigo: string, cantidad: number): Promise<Producto | null> {
    const result = await this.pool.query<ProductoRow>(
      `UPDATE producto
       SET stock = stock + $2
       WHERE codigo_producto = $1
         AND activo = TRUE
       RETURNING codigo_producto, codigo_barras, nombre, precio, stock, activo`,
      [codigo, cantidad],
    );
    const row = result.rows[0];
    return row ? hidratarProducto(row) : null;
  }

  async eliminar(codigo: string): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE producto
       SET activo = FALSE
       WHERE codigo_producto = $1
         AND activo = TRUE`,
      [codigo],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async restaurar(codigo: string): Promise<Producto | null> {
    const result = await this.pool.query<ProductoRow>(
      `UPDATE producto
       SET activo = TRUE
       WHERE codigo_producto = $1
       RETURNING codigo_producto, codigo_barras, nombre, precio, stock, activo`,
      [codigo],
    );
    const row = result.rows[0];
    return row ? hidratarProducto(row) : null;
  }
}
