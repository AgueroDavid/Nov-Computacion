import { Pool } from "pg";
import { RolEmpleado } from "../../src/core/entities/empleado";
import { EmpleadoRepository } from "../../src/infrastructure/repositories/empleado.repository";

describe("Integración: EmpleadoRepository con PostgreSQL Docker", () => {
  let pool: Pool;
  let repo: EmpleadoRepository;
  const idsCreados: number[] = [];

  beforeAll(() => {
    pool = new Pool({
      host: process.env.PGHOST ?? "localhost",
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "nova_computacion",
      user: process.env.PGUSER ?? "nova_admin",
      password: process.env.PGPASSWORD ?? "nova_password",
    });
    repo = new EmpleadoRepository(pool);
  });

  afterEach(async () => {
    if (idsCreados.length > 0) {
      await pool.query("DELETE FROM empleado WHERE id_empleado = ANY($1)", [idsCreados]);
      idsCreados.length = 0;
    }
  });

  afterAll(async () => {
    await pool.end();
  });

  test("crea con legajo automático, actualiza y aplica baja lógica", async () => {
    const creado = await repo.crear({
      nombre: "Ana",
      apellido: "CRUD",
      rol: RolEmpleado.VENDEDOR,
    });
    idsCreados.push(creado.id);

    expect(creado.legajo).toMatch(/^LEG-\d{4,}$/);
    expect(creado.activo).toBe(true);
    expect(creado.nombre).toBe("Ana");
    expect(creado.apellido).toBe("CRUD");

    const activos = await repo.listarTodos();
    expect(activos.some((empleado) => empleado.id === creado.id)).toBe(true);

    const actualizado = await repo.actualizar(creado.id, {
      nombre: "Ana María",
      apellido: "CRUD",
      rol: RolEmpleado.TECNICO,
    });
    expect(actualizado?.nombre).toBe("Ana María");
    expect(actualizado?.rol).toBe(RolEmpleado.TECNICO);
    expect(actualizado?.legajo).toBe(creado.legajo);

    expect(await repo.eliminar(creado.id)).toBe(true);
    expect(await repo.eliminar(creado.id)).toBe(false);
    expect(await repo.obtenerPorId(creado.id)).toBeNull();

    const activosTrasBaja = await repo.listarTodos();
    expect(activosTrasBaja.some((empleado) => empleado.id === creado.id)).toBe(false);

    const persistido = await pool.query<{ activo: boolean; legajo: string }>(
      "SELECT activo, legajo FROM empleado WHERE id_empleado = $1",
      [creado.id],
    );
    expect(persistido.rows[0]?.activo).toBe(false);
    expect(persistido.rows[0]?.legajo).toBe(creado.legajo);
  });

  test("rechaza roles fuera del dominio", async () => {
    await expect(repo.crear({
      nombre: "Rol",
      apellido: "Inválido",
      rol: "ADMIN" as RolEmpleado,
    })).rejects.toThrow("VENDEDOR o TECNICO");
  });

  test("no actualiza empleados dados de baja", async () => {
    const creado = await repo.crear({
      nombre: "Baja",
      apellido: "CRUD",
      rol: RolEmpleado.VENDEDOR,
    });
    idsCreados.push(creado.id);
    await repo.eliminar(creado.id);

    expect(await repo.actualizar(creado.id, {
      nombre: "No debe cambiar",
      apellido: "CRUD",
      rol: RolEmpleado.TECNICO,
    })).toBeNull();
  });
});
