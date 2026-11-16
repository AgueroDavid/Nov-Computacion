import { Pool } from "pg";
import { Dinero } from "../../src/core/shared/dinero";
import { Producto } from "../../src/core/entities/producto";
import { ProductoRepository } from "../../src/infrastructure/repositories/producto.repository";

describe("Integración: ProductoRepository con PostgreSQL Docker", () => {
  let pool: Pool;
  let repo: ProductoRepository;

  beforeAll(() => {
    pool = new Pool({
      host: process.env.PGHOST ?? "localhost",
      port: Number(process.env.PGPORT ?? 5432),
      database: process.env.PGDATABASE ?? "nova_computacion",
      user: process.env.PGUSER ?? "nova_admin",
      password: process.env.PGPASSWORD ?? "nova_password",
    });
    repo = new ProductoRepository(pool);
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM historial_estado");
    await pool.query("DELETE FROM historial_estados_orden");
    await pool.query("DELETE FROM repuesto_utilizado");
    await pool.query("DELETE FROM cobro_orden");
    await pool.query("DELETE FROM orden_trabajo");
    await pool.query("DELETE FROM detalle_venta");
    await pool.query("DELETE FROM venta");
    await pool.query("DELETE FROM producto");
    await pool.query(
      `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
       VALUES ($1, $2, $3, $4, $5)`,
      ["P001", "7790000000013", "Memoria RAM 16GB", 50_000, 10],
    );
  });

  afterAll(async () => {
    await pool.end();
  });

  test("lista y busca productos por código, código de barras o nombre", async () => {
    await pool.query(
      `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
       VALUES ($1, $2, $3, $4, $5)`,
      ["P002", "7790000000020", "SSD 1 TB", 120_000, 4],
    );

    const todos = await repo.listar();
    expect(todos.map((producto) => producto.codigo)).toEqual(["P001", "P002"]);

    const porNombre = await repo.listar("ssd");
    expect(porNombre).toHaveLength(1);
    expect(porNombre[0]?.codigo).toBe("P002");

    const porCodigoBarras = await repo.listar("0000000013");
    expect(porCodigoBarras).toHaveLength(1);
    expect(porCodigoBarras[0]?.codigo).toBe("P001");

    expect(await repo.listar("no-existe")).toEqual([]);
  });

  test("ordena por código de forma ascendente en el listado y en la búsqueda", async () => {
    await pool.query(
      `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
       VALUES ($1, $2, $3, $4, $5), ($6, $7, $8, $9, $10), ($11, $12, $13, $14, $15)`,
      [
        "P010", "7790000000105", "Gabinete ATX", 90_000, 2,
        "P003", "7790000000037", "Gabinete Mini", 70_000, 3,
        "P002", "7790000000020", "Gabinete Micro", 60_000, 4,
      ],
    );

    const todos = await repo.listar();
    expect(todos.map((producto) => producto.codigo)).toEqual([
      "P001",
      "P002",
      "P003",
      "P010",
    ]);

    const busqueda = await repo.listar("gabinete");
    expect(busqueda.map((producto) => producto.codigo)).toEqual([
      "P002",
      "P003",
      "P010",
    ]);
  });

  test("crea un producto y lo recupera con su precio y stock", async () => {
    const { producto: creado, reactivado } = await repo.crear(new Producto(
      "P010",
      "Fuente 750W",
      Dinero.desdeUnidades(99_999.99),
      6,
      "7790000000105",
    ));

    expect(reactivado).toBe(false);
    expect(creado.codigo).toBe("P010");
    expect(creado.codigoBarras).toBe("7790000000105");
    expect(creado.precioActual.enUnidades()).toBe(99_999.99);
    expect(creado.stock).toBe(6);
    expect(creado.activo).toBe(true);

    const recuperado = await repo.obtenerPorCodigo("7790000000105");
    expect(recuperado?.nombre).toBe("Fuente 750W");
  });

  test("actualiza código, código de barras, nombre y precio sin alterar el stock", async () => {
    const actualizado = await repo.actualizar("P001", {
      codigo: "P001-N",
      codigoBarras: "7790000000099",
      nombre: "Memoria RAM 16GB DDR5",
      precioUnitario: 55_500.5,
    });

    expect(actualizado?.codigo).toBe("P001-N");
    expect(actualizado?.codigoBarras).toBe("7790000000099");
    expect(actualizado?.nombre).toBe("Memoria RAM 16GB DDR5");
    expect(actualizado?.precioActual.enUnidades()).toBe(55_500.5);
    expect(actualizado?.stock).toBe(10);

    expect(await repo.obtenerPorCodigo("P001")).toBeNull();
    const porNuevoCodigo = await repo.obtenerPorCodigo("P001-N");
    expect(porNuevoCodigo?.codigoBarras).toBe("7790000000099");
  });

  test("ingresa stock sumando la cantidad de forma atómica", async () => {
    const actualizado = await repo.ingresarStock("P001", 15);

    expect(actualizado?.stock).toBe(25);
    const persistido = await repo.obtenerPorCodigo("P001");
    expect(persistido?.stock).toBe(25);
    expect(await repo.ingresarStock("NO-EXISTE", 1)).toBeNull();
  });

  test("aplica baja lógica, oculta el producto y permite restaurarlo", async () => {
    expect(await repo.eliminar("P001")).toBe(true);
    expect(await repo.eliminar("P001")).toBe(false);

    expect(await repo.listar()).toEqual([]);
    expect(await repo.obtenerPorCodigo("P001")).toBeNull();
    expect(await repo.ingresarStock("P001", 1)).toBeNull();

    const baja = await pool.query<{ activo: boolean }>(
      "SELECT activo FROM producto WHERE codigo_producto = $1",
      ["P001"],
    );
    expect(baja.rows[0]?.activo).toBe(false);

    const restaurado = await repo.restaurar("P001");
    expect(restaurado?.activo).toBe(true);
    expect(await repo.listar()).toHaveLength(1);
    expect(await repo.restaurar("NO-EXISTE")).toBeNull();
  });

  test("traduce el conflicto de código o código de barras duplicado", async () => {
    await expect(repo.crear(new Producto(
      "P003",
      "Otro producto",
      Dinero.desdeUnidades(1_000),
      1,
      "7790000000013",
    ))).rejects.toThrow("Ya existe un producto con ese código o código de barras.");

    await expect(repo.crear(new Producto(
      "P001",
      "Otro producto",
      Dinero.desdeUnidades(1_000),
      1,
      "7790000000999",
    ))).rejects.toThrow("Ya existe un producto con ese código o código de barras.");
  });

  test("reactiva un producto dado de baja reutilizando su código", async () => {
    expect(await repo.eliminar("P001")).toBe(true);

    const { producto, reactivado } = await repo.crear(new Producto(
      "P001",
      "Memoria RAM 32GB",
      Dinero.desdeUnidades(80_000),
      7,
      "7790000000013",
    ));

    expect(reactivado).toBe(true);
    expect(producto.codigo).toBe("P001");
    expect(producto.nombre).toBe("Memoria RAM 32GB");
    expect(producto.precioActual.enUnidades()).toBe(80_000);
    expect(producto.stock).toBe(7);
    expect(producto.activo).toBe(true);

    const filas = await pool.query(
      "SELECT COUNT(*)::int AS cantidad FROM producto WHERE codigo_producto = $1",
      ["P001"],
    );
    expect(filas.rows[0]?.cantidad).toBe(1);
  });

  test("reactiva por código de barras aunque el payload use un código nuevo", async () => {
    expect(await repo.eliminar("P001")).toBe(true);

    const { producto, reactivado } = await repo.crear(new Producto(
      "P020",
      "Memoria RAM recuperada",
      Dinero.desdeUnidades(45_000),
      3,
      "7790000000013",
    ));

    expect(reactivado).toBe(true);
    expect(producto.codigo).toBe("P020");
    expect(producto.codigoBarras).toBe("7790000000013");
    expect(producto.activo).toBe(true);

    const anterior = await pool.query(
      "SELECT COUNT(*)::int AS cantidad FROM producto WHERE codigo_producto = $1",
      ["P001"],
    );
    expect(anterior.rows[0]?.cantidad).toBe(0);
  });

  test("rechaza la reactivación si dos productos dados de baja coinciden con el payload", async () => {
    await pool.query(
      `INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock, activo)
       VALUES ($1, $2, $3, $4, $5, FALSE)`,
      ["P030", "7790000000030", "Producto inactivo por código de barras", 10_000, 1],
    );
    expect(await repo.eliminar("P001")).toBe(true);

    await expect(repo.crear(new Producto(
      "P001",
      "Producto ambiguo",
      Dinero.desdeUnidades(1_000),
      1,
      "7790000000030",
    ))).rejects.toThrow("varios productos dados de baja");
  });
});
