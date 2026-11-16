import type { Request, Response } from "express";
import { ObtenerProductoUseCase } from "../../application/use-cases/obtener-producto.use-case";
import { ListarProductosUseCase } from "../../application/use-cases/listar-productos.use-case";
import {
  CrearProductoUseCase,
  type CrearProductoDTO,
} from "../../application/use-cases/crear-producto.use-case";
import {
  ActualizarProductoUseCase,
  type ActualizarProductoDTO,
} from "../../application/use-cases/actualizar-producto.use-case";
import { IngresarStockProductoUseCase } from "../../application/use-cases/ingresar-stock-producto.use-case";
import { EliminarProductoUseCase } from "../../application/use-cases/eliminar-producto.use-case";
import { RestaurarProductoUseCase } from "../../application/use-cases/restaurar-producto.use-case";
import type { Producto } from "../../core/entities/producto";

function productoDTO(producto: Producto) {
  return {
    codigoProducto: producto.codigo,
    codigoBarras: producto.codigoBarras,
    nombre: producto.nombre,
    precioUnitario: producto.precioActual.enUnidades(),
    stock: producto.stock,
    activo: producto.activo,
  };
}

function mensajeDeError(error: unknown, porDefecto: string): string {
  return error instanceof Error ? error.message : porDefecto;
}

export class ProductoController {
  constructor(
    private readonly obtenerProductoUseCase: ObtenerProductoUseCase,
    private readonly listarProductosUseCase: ListarProductosUseCase,
    private readonly crearProductoUseCase: CrearProductoUseCase,
    private readonly actualizarProductoUseCase: ActualizarProductoUseCase,
    private readonly ingresarStockProductoUseCase: IngresarStockProductoUseCase,
    private readonly eliminarProductoUseCase: EliminarProductoUseCase,
    private readonly restaurarProductoUseCase: RestaurarProductoUseCase,
  ) {}

  async listar(req: Request, res: Response): Promise<void> {
    try {
      const termino = typeof req.query.q === "string" ? req.query.q : undefined;
      const productos = await this.listarProductosUseCase.ejecutar(termino);
      res.status(200).json(productos.map(productoDTO));
    } catch (error) {
      res.status(500).json({
        error: mensajeDeError(error, "Ocurrió un error al listar los productos."),
      });
    }
  }

  async obtenerPorCodigo(req: Request, res: Response): Promise<void> {
    try {
      const codigo = req.params.codigo;
      if (typeof codigo !== "string" || !codigo.trim()) {
        res.status(400).json({ error: "El código del producto es obligatorio." });
        return;
      }

      const producto = await this.obtenerProductoUseCase.ejecutar(codigo);
      if (!producto) {
        res.status(404).json({ error: `No existe el producto ${codigo}.` });
        return;
      }

      res.status(200).json(productoDTO(producto));
    } catch (error) {
      res.status(500).json({
        error: mensajeDeError(error, "Ocurrió un error al buscar el producto."),
      });
    }
  }

  async crear(req: Request, res: Response): Promise<void> {
    try {
      const body = (req.body ?? {}) as Partial<CrearProductoDTO> & { precio?: unknown };
      const precioUnitario = body.precioUnitario ?? body.precio;
      if (typeof precioUnitario !== "number") {
        throw new Error("El precio debe ser un número no negativo.");
      }
      if (typeof body.stock !== "number" && body.stock !== undefined) {
        throw new Error("El stock inicial debe ser un entero no negativo.");
      }

      const resultado = await this.crearProductoUseCase.ejecutar({
        codigo: body.codigo as string,
        nombre: body.nombre as string,
        precioUnitario,
        ...(body.stock === undefined ? {} : { stock: body.stock }),
        ...(body.codigoBarras === undefined ? {} : { codigoBarras: body.codigoBarras }),
      });
      res
        .status(resultado.reactivado ? 200 : 201)
        .json(productoDTO(resultado.producto));
    } catch (error) {
      res.status(400).json({
        error: mensajeDeError(error, "Ocurrió un error al crear el producto."),
      });
    }
  }

  async actualizar(req: Request, res: Response): Promise<void> {
    try {
      const codigoActual = req.params.id;
      if (typeof codigoActual !== "string" || !codigoActual.trim()) {
        throw new Error("El código actual del producto es obligatorio.");
      }

      const body = (req.body ?? {}) as Partial<ActualizarProductoDTO> & { precio?: unknown };
      const precioUnitario = body.precioUnitario ?? body.precio;
      if (precioUnitario !== undefined && typeof precioUnitario !== "number") {
        throw new Error("El precio debe ser un número no negativo.");
      }

      const dto: ActualizarProductoDTO = {
        ...(body.codigo === undefined ? {} : { codigo: body.codigo }),
        ...(body.codigoBarras === undefined ? {} : { codigoBarras: body.codigoBarras }),
        ...(body.nombre === undefined ? {} : { nombre: body.nombre }),
        ...(precioUnitario === undefined ? {} : { precioUnitario }),
      };
      const producto = await this.actualizarProductoUseCase.ejecutar(codigoActual, dto);
      res.status(200).json(productoDTO(producto));
    } catch (error) {
      res.status(400).json({
        error: mensajeDeError(error, "Ocurrió un error al actualizar el producto."),
      });
    }
  }

  async eliminar(req: Request, res: Response): Promise<void> {
    try {
      const codigo = req.params.id;
      if (typeof codigo !== "string" || !codigo.trim()) {
        throw new Error("El código del producto es obligatorio.");
      }

      await this.eliminarProductoUseCase.ejecutar(codigo);
      res.status(200).json({ mensaje: "Producto eliminado correctamente." });
    } catch (error) {
      const mensaje = mensajeDeError(error, "Ocurrió un error al eliminar el producto.");
      res.status(mensaje.startsWith("No existe") ? 404 : 400).json({ error: mensaje });
    }
  }

  async restaurar(req: Request, res: Response): Promise<void> {
    try {
      const codigo = req.params.id;
      if (typeof codigo !== "string" || !codigo.trim()) {
        throw new Error("El código del producto es obligatorio.");
      }

      const producto = await this.restaurarProductoUseCase.ejecutar(codigo);
      res.status(200).json(productoDTO(producto));
    } catch (error) {
      const mensaje = mensajeDeError(error, "Ocurrió un error al restaurar el producto.");
      res.status(mensaje.startsWith("No existe") ? 404 : 400).json({ error: mensaje });
    }
  }

  async ingresarStock(req: Request, res: Response): Promise<void> {
    try {
      const codigo = req.params.id;
      if (typeof codigo !== "string" || !codigo.trim()) {
        throw new Error("El código del producto es obligatorio.");
      }
      const cantidad = req.body?.cantidad;
      if (typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error("La cantidad ingresada debe ser un entero positivo.");
      }

      const producto = await this.ingresarStockProductoUseCase.ejecutar(codigo, cantidad);
      res.status(200).json(productoDTO(producto));
    } catch (error) {
      res.status(400).json({
        error: mensajeDeError(error, "Ocurrió un error al actualizar el stock."),
      });
    }
  }
}
