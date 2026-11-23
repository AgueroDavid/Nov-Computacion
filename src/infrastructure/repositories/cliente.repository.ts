import type { Pool } from "pg";
import { Cliente } from "../../core/entities/cliente";

interface ClienteRow {
  id_cliente: number;
  dni: string;
  nombre: string;
  apellido: string;
  direccion: string;
  telefono: string;
  codigo_postal: string;
  correo: string | null;
}

function mapearCliente(row: ClienteRow): Cliente {
  return new Cliente(row.id_cliente, {
    nombre: row.nombre,
    apellido: row.apellido,
    dni: row.dni,
    direccion: row.direccion,
    telefono: row.telefono,
    codigoPostal: row.codigo_postal,
    correo: row.correo,
  });
}

function mensajeDeBaseDeDatos(error: unknown): Error {
  if (typeof error === "object" && error !== null && "code" in error) {
    const codigo = (error as { code?: string }).code;
    if (codigo === "23505") {
      return new Error("Ya existe un cliente registrado con ese DNI.");
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}

/** Adaptador PostgreSQL para persistir y recuperar clientes. */
export class ClienteRepository {
  constructor(private readonly pool: Pool) {}

  async obtenerPorId(id: number): Promise<Cliente | null> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new RangeError("El id del cliente debe ser positivo.");
    }
    const result = await this.pool.query<ClienteRow>(
      `SELECT id_cliente, dni, nombre, apellido, direccion, telefono, codigo_postal, correo
       FROM cliente
       WHERE id_cliente = $1`,
      [id],
    );
    const row = result.rows[0];
    return row ? mapearCliente(row) : null;
  }

  async buscarPorNombre(nombre: string): Promise<Cliente[]> {
    const termino = nombre.trim();
    if (!termino) return [];

    const coincidencia = `%${termino}%`;
    const result = await this.pool.query<ClienteRow>(
      `SELECT id_cliente, dni, nombre, apellido, direccion, telefono, codigo_postal, correo
       FROM cliente
       WHERE nombre ILIKE $1
          OR apellido ILIKE $1
          OR (nombre || ' ' || apellido) ILIKE $1
          OR dni ILIKE $1
       ORDER BY nombre, apellido
       LIMIT 20`,
      [coincidencia],
    );

    return result.rows.map(mapearCliente);
  }

  async guardar(cliente: Cliente): Promise<Cliente> {
    const valores = [
      cliente.nombre,
      cliente.apellido,
      cliente.dni,
      cliente.direccion,
      cliente.telefono,
      cliente.codigoPostal,
      cliente.correo,
    ];

    try {
      if (cliente.id === null) {
        const result = await this.pool.query<ClienteRow>(
          `INSERT INTO cliente (
             nombre,
             apellido,
             dni,
             direccion,
             telefono,
             codigo_postal,
             correo
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id_cliente, nombre, apellido, dni, direccion, telefono, codigo_postal, correo`,
          valores,
        );
        const row = result.rows[0];
        if (!row) throw new Error("PostgreSQL no devolvió el cliente creado.");
        cliente.asignarId(row.id_cliente);
        return cliente;
      }

      const result = await this.pool.query<ClienteRow>(
        `UPDATE cliente
         SET nombre = $1,
             apellido = $2,
             dni = $3,
             direccion = $4,
             telefono = $5,
             codigo_postal = $6,
             correo = $7
         WHERE id_cliente = $8
         RETURNING id_cliente, nombre, apellido, dni, direccion, telefono, codigo_postal, correo`,
        [...valores, cliente.id],
      );
      if (!result.rows[0]) {
        throw new Error(`No existe el cliente ${cliente.id} para actualizar.`);
      }

      return cliente;
    } catch (error) {
      throw mensajeDeBaseDeDatos(error);
    }
  }
}
