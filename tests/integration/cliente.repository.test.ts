import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { Cliente } from "../../src/core/entities/cliente";
import { ClienteRepository } from "../../src/infrastructure/repositories/cliente.repository";

describe("Integración: ClienteRepository con PostgreSQL", () => {
  let pool: Pool;
  let repository: ClienteRepository;
  let dniPrueba: string;

  beforeAll(() => {
    pool = new Pool({
      host: process.env.PGHOST ?? "localhost",
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "nova_computacion",
      user: process.env.PGUSER ?? "nova_admin",
      password: process.env.PGPASSWORD ?? "nova_password",
    });
    repository = new ClienteRepository(pool);
  });

  beforeEach(() => {
    dniPrueba = `T${randomUUID().replaceAll("-", "").slice(0, 19)}`;
  });

  afterEach(async () => {
    await pool.query("DELETE FROM cliente WHERE dni = $1", [dniPrueba]);
  });

  afterAll(async () => {
    await pool.end();
  });

  test("guarda un cliente completo y le asigna el ID generado por PostgreSQL", async () => {
    const datos = {
      nombre: "Julia",
      apellido: "Prueba",
      dni: dniPrueba,
      direccion: "Calle de Integración 42",
      telefono: "3515554242",
      codigoPostal: "5000",
    };
    const cliente = new Cliente(null, datos);

    const guardado = await repository.guardar(cliente);

    expect(guardado.id).toEqual(expect.any(Number));
    expect(guardado.nombre).toBe(datos.nombre);
    expect(guardado.apellido).toBe(datos.apellido);
    expect(guardado.dni).toBe(datos.dni);
    expect(guardado.direccion).toBe(datos.direccion);
    expect(guardado.telefono).toBe(datos.telefono);
    expect(guardado.codigoPostal).toBe(datos.codigoPostal);
  });

  test("busca clientes por coincidencias parciales de nombre o apellido sin distinguir mayúsculas", async () => {
    const cliente = new Cliente(null, {
      nombre: "Mónica",
      apellido: "Bianchi",
      dni: dniPrueba,
      direccion: "Calle de búsqueda 8",
      telefono: "3515554242",
      codigoPostal: "5000",
    });
    const guardado = await repository.guardar(cliente);

    const porNombre = await repository.buscarPorNombre("mÓnI");
    const porApellido = await repository.buscarPorNombre("bian");

    expect(porNombre.some((resultado) => resultado.id === guardado.id)).toBe(true);
    expect(porApellido.some((resultado) => resultado.id === guardado.id)).toBe(true);
  });
});
