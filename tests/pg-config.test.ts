import {
  BASE_DATOS_PRODUCCION,
  BASE_DATOS_PRUEBAS,
  obtenerConfiguracionPostgres,
  validarBaseDatosPruebas,
} from "../src/infrastructure/database/pg-config";

describe("Configuración y guarda de seguridad de PostgreSQL para tests", () => {
  test("en entorno de pruebas (NODE_ENV=test) usa exclusivamente nova_computacion_test por defecto", () => {
    const config = obtenerConfiguracionPostgres({ NODE_ENV: "test" });
    expect(config.database).toBe(BASE_DATOS_PRUEBAS);
  });

  test("aborta si en entorno de pruebas se intenta apuntar a nova_computacion", () => {
    expect(() =>
      obtenerConfiguracionPostgres({
        NODE_ENV: "test",
        PGDATABASE: BASE_DATOS_PRODUCCION,
      }),
    ).toThrow("nova_computacion");

    expect(() =>
      validarBaseDatosPruebas({
        PGDATABASE: BASE_DATOS_PRODUCCION,
      }),
    ).toThrow("nova_computacion");
  });

  test("aborta si en entorno de pruebas se intenta apuntar a una base distinta de nova_computacion_test", () => {
    expect(() =>
      validarBaseDatosPruebas({
        PGDATABASE: "otra_base",
      }),
    ).toThrow(BASE_DATOS_PRUEBAS);
  });

  test("fuera de entorno de pruebas mantiene nova_computacion por defecto", () => {
    const config = obtenerConfiguracionPostgres({ NODE_ENV: "development" });
    expect(config.database).toBe(BASE_DATOS_PRODUCCION);
  });
});
