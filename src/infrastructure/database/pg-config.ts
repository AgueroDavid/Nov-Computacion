import { Pool, type PoolConfig } from "pg";

export const BASE_DATOS_PRODUCCION = "nova_computacion";
export const BASE_DATOS_PRUEBAS = "nova_computacion_test";

export function esEntornoPruebas(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "test" || env.JEST_WORKER_ID !== undefined;
}

/**
 * Garantiza que el entorno de pruebas apunte exclusivamente a `nova_computacion_test`
 * y aborta de inmediato si se intenta usar `nova_computacion` u otra base.
 */
export function validarBaseDatosPruebas(env: NodeJS.ProcessEnv = process.env): string {
  const database = (env.PGDATABASE_TEST ?? env.PGDATABASE ?? BASE_DATOS_PRUEBAS).trim();

  if (database === BASE_DATOS_PRODUCCION) {
    throw new Error(
      `[SEGURIDAD] Abortado: los tests no pueden ejecutarse contra la base de datos '${BASE_DATOS_PRODUCCION}'. ` +
        `Usá '${BASE_DATOS_PRUEBAS}'.`,
    );
  }

  if (database !== BASE_DATOS_PRUEBAS) {
    throw new Error(
      `[SEGURIDAD] Abortado: en entorno de pruebas la base de datos debe ser exclusivamente '${BASE_DATOS_PRUEBAS}' ` +
        `(recibido: '${database || "(vacío)"}').`,
    );
  }

  return database;
}

/** Construye la configuración de PostgreSQL respetando el aislamiento de pruebas (`NODE_ENV=test`). */
export function obtenerConfiguracionPostgres(
  env: NodeJS.ProcessEnv = process.env,
): PoolConfig {
  const database = esEntornoPruebas(env)
    ? validarBaseDatosPruebas(env)
    : (env.PGDATABASE ?? BASE_DATOS_PRODUCCION);

  return {
    host: env.PGHOST ?? "localhost",
    port: Number(env.PGPORT ?? 5432),
    database,
    user: env.PGUSER ?? "nova_admin",
    password: env.PGPASSWORD ?? "nova_password",
  };
}

/** Crea un Pool de PostgreSQL validado exclusivamente para tests de integración. */
export function crearPoolPruebas(env: NodeJS.ProcessEnv = process.env): Pool {
  const database = validarBaseDatosPruebas(env);
  return new Pool({
    host: env.PGHOST ?? "localhost",
    port: Number(env.PGPORT ?? 5432),
    database,
    user: env.PGUSER ?? "nova_admin",
    password: env.PGPASSWORD ?? "nova_password",
  });
}
