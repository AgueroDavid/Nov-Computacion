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
}

/** Adaptador PostgreSQL para persistir y recuperar clientes. */
export class ClienteRepository {
  constructor(private readonly pool: Pool) {}

  async buscarPorNombre(nombre: string): Promise<Cliente[]> {
    const termino = nombre.trim();
    if (!termino) return [];

    const coincidencia = `%${termino}%`;
    const result = await this.pool.query<ClienteRow>(
      `SELECT id_cliente, dni, nombre, apellido, direccion, telefono, codigo_postal
       FROM cliente
       WHERE nombre ILIKE $1
          OR apellido ILIKE $1
          OR (nombre || ' ' || apellido) ILIKE $1
       ORDER BY nombre, apellido
       LIMIT 20`,
      [coincidencia],
    );

    return result.rows.map((row) => new Cliente(row.id_cliente, {
      nombre: row.nombre,
      apellido: row.apellido,
      dni: row.dni,
      direccion: row.direccion,
      telefono: row.telefono,
      codigoPostal: row.codigo_postal,
    }));
  }

  async guardar(cliente: Cliente): Promise<Cliente> {
    const valores = [
      cliente.nombre,
      cliente.apellido,
      cliente.dni,
      cliente.direccion,
      cliente.telefono,
      cliente.codigoPostal,
    ];

    if (cliente.id === null) {
      const result = await this.pool.query<ClienteRow>(
        `INSERT INTO cliente (
           nombre,
           apellido,
           dni,
           direccion,
           telefono,
           codigo_postal
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id_cliente, nombre, apellido, dni, direccion, telefono, codigo_postal`,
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
           codigo_postal = $6
       WHERE id_cliente = $7
       RETURNING id_cliente, nombre, apellido, dni, direccion, telefono, codigo_postal`,
      [...valores, cliente.id],
    );
    if (!result.rows[0]) {
      throw new Error(`No existe el cliente ${cliente.id} para actualizar.`);
    }

    return cliente;
  }
}
