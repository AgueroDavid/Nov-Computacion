import type { Request, Response } from "express";
import type { Pool } from "pg";
import {
  ConsultarReportesUseCase,
  type ReportesRepositoryPort,
  type VentasDiaReporte,
  type VentasMesReporte,
} from "../src/application/use-cases/consultar-reportes.use-case";
import { ReportesController } from "../src/api/controllers/reportes.controller";
import {
  obtenerFechaHoyArgentina,
  obtenerMesActualArgentina,
  resolverFechaArgentina,
  resolverMesArgentina,
  validarFechaIso,
  validarMesIso,
  ZONA_HORARIA_ARGENTINA,
} from "../src/core/shared/fecha-argentina";
import { ReportesRepository } from "../src/infrastructure/repositories/reportes.repository";

function reporteDePrueba(fecha: string): VentasDiaReporte {
  return {
    fecha,
    cantidadVentas: 2,
    total: 15_000,
    efectivo: 10_000,
    tarjetaCredito: 0,
    transferencia: 5_000,
  };
}

function reporteMensualDePrueba(mes: string): VentasMesReporte {
  return {
    mes,
    cantidadOperaciones: 5,
    total: 42_000,
    efectivo: 20_000,
    tarjetaCredito: 12_000,
    transferencia: 10_000,
  };
}

function crearRepoMock(overrides: Partial<ReportesRepositoryPort> = {}): ReportesRepositoryPort {
  return {
    ventasDelDia: async (fecha?: string) => reporteDePrueba(fecha ?? ""),
    ventasDelMes: async (mes?: string) => reporteMensualDePrueba(mes ?? ""),
    productosMasVendidos: async () => [],
    trabajosTecnicos: async () => [],
    ...overrides,
  };
}

function crearResponseMock() {
  const estado: { statusCode?: number; body?: unknown } = {};
  const res = {
    status(code: number) {
      estado.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      estado.body = payload;
      return this;
    },
  } as unknown as Response;

  return { res, estado };
}

describe("Fecha y mes en horario de Argentina (America/Argentina/Tucuman)", () => {
  test("mantiene el día local argentino en horario nocturno UTC-3 (23:30 hs) sin saltar al día siguiente UTC", () => {
    const nocheArgentina = new Date("2026-11-19T23:30:00-03:00");
    // En UTC este instante ya corresponde a 2026-11-20T02:30:00.000Z.
    expect(nocheArgentina.toISOString()).toBe("2026-11-20T02:30:00.000Z");
    expect(obtenerFechaHoyArgentina(nocheArgentina)).toBe("2026-11-19");
    expect(resolverFechaArgentina(undefined, nocheArgentina)).toBe("2026-11-19");
  });

  test("cambia de día recién al cruzar la medianoche en Argentina (00:05 hs UTC-3)", () => {
    const madrugadaArgentina = new Date("2026-11-20T00:05:00-03:00");
    expect(obtenerFechaHoyArgentina(madrugadaArgentina)).toBe("2026-11-20");
  });

  test("mantiene el mes local argentino al cierre de mes nocturno UTC-3 (30/11 23:30 hs) sin saltar al mes siguiente UTC", () => {
    const cierreMesNocturno = new Date("2026-11-30T23:30:00-03:00");
    // En UTC este instante ya corresponde a diciembre (2026-12-01T02:30:00.000Z).
    expect(cierreMesNocturno.toISOString()).toBe("2026-12-01T02:30:00.000Z");
    expect(obtenerMesActualArgentina(cierreMesNocturno)).toBe("2026-11");
    expect(resolverMesArgentina(undefined, cierreMesNocturno)).toBe("2026-11");
  });

  test("cambia de mes recién al cruzar la medianoche local argentina y respeta cambio de año nocturno", () => {
    const inicioDiciembre = new Date("2026-12-01T00:05:00-03:00");
    const cierreAnioNocturno = new Date("2026-12-31T23:45:00-03:00");

    expect(obtenerMesActualArgentina(inicioDiciembre)).toBe("2026-12");
    expect(cierreAnioNocturno.toISOString()).toBe("2027-01-01T02:45:00.000Z");
    expect(obtenerMesActualArgentina(cierreAnioNocturno)).toBe("2026-12");
  });

  test("acepta y normaliza fechas YYYY-MM-DD y meses YYYY-MM explícitos", () => {
    expect(validarFechaIso(" 2026-11-16 ")).toBe("2026-11-16");
    expect(resolverFechaArgentina("2026-11-16", new Date("2026-11-19T23:30:00-03:00"))).toBe(
      "2026-11-16",
    );
    expect(validarMesIso(" 2026-11 ")).toBe("2026-11");
    expect(resolverMesArgentina("2026-10", new Date("2026-11-30T23:30:00-03:00"))).toBe("2026-10");
  });

  test.each(["16-11-2026", "2026/11/16", "2026-13-01", "2026-02-30", "invalida"])(
    "rechaza la fecha inválida %p",
    (fechaInvalida) => {
      expect(() => validarFechaIso(fechaInvalida)).toThrow(RangeError);
    },
  );

  test.each(["2026-00", "2026-13", "11-2026", "2026-11-16", "invalido"])(
    "rechaza el mes inválido %p",
    (mesInvalido) => {
      expect(() => validarMesIso(mesInvalido)).toThrow(RangeError);
    },
  );
});

describe("ConsultarReportesUseCase", () => {
  test("usa la fecha actual en horario de Argentina a las 23:30 hs cuando no se informa fecha", async () => {
    let fechaConsultada: string | undefined;
    const repo = crearRepoMock({
      ventasDelDia: async (fecha?: string) => {
        fechaConsultada = fecha;
        return reporteDePrueba(fecha ?? "");
      },
    });
    const useCase = new ConsultarReportesUseCase(
      repo,
      () => new Date("2026-11-19T23:30:00-03:00"),
    );

    const resultado = await useCase.ventasDelDia();

    expect(fechaConsultada).toBe("2026-11-19");
    expect(resultado.fecha).toBe("2026-11-19");
  });

  test("permite filtrar el reporte diario por una fecha anterior explícita", async () => {
    let fechaConsultada: string | undefined;
    const repo = crearRepoMock({
      ventasDelDia: async (fecha?: string) => {
        fechaConsultada = fecha;
        return reporteDePrueba(fecha ?? "");
      },
    });
    const useCase = new ConsultarReportesUseCase(
      repo,
      () => new Date("2026-11-19T23:30:00-03:00"),
    );

    const resultado = await useCase.ventasDelDia("2026-11-16");

    expect(fechaConsultada).toBe("2026-11-16");
    expect(resultado.fecha).toBe("2026-11-16");
  });

  test("rechaza una fecha inválida sin consultar al repositorio", () => {
    let invocado = false;
    const repo = crearRepoMock({
      ventasDelDia: async () => {
        invocado = true;
        return reporteDePrueba("2026-11-16");
      },
    });
    const useCase = new ConsultarReportesUseCase(repo);

    expect(() => useCase.ventasDelDia("2026-02-30")).toThrow(RangeError);
    expect(invocado).toBe(false);
  });

  test("usa el mes actual en horario de Argentina en el cruce de mes nocturno (30/11 23:30 hs) cuando no se informa mes", async () => {
    let mesConsultado: string | undefined;
    const repo = crearRepoMock({
      ventasDelMes: async (mes?: string) => {
        mesConsultado = mes;
        return reporteMensualDePrueba(mes ?? "");
      },
    });
    const useCase = new ConsultarReportesUseCase(
      repo,
      () => new Date("2026-11-30T23:30:00-03:00"),
    );

    const resultado = await useCase.ventasDelMes();

    expect(mesConsultado).toBe("2026-11");
    expect(resultado.mes).toBe("2026-11");
  });

  test("permite filtrar el reporte mensual por un mes explícito y rechaza meses inválidos", async () => {
    let mesConsultado: string | undefined;
    const repo = crearRepoMock({
      ventasDelMes: async (mes?: string) => {
        mesConsultado = mes;
        return reporteMensualDePrueba(mes ?? "");
      },
    });
    const useCase = new ConsultarReportesUseCase(
      repo,
      () => new Date("2026-11-30T23:30:00-03:00"),
    );

    const resultado = await useCase.ventasDelMes("2026-10");
    expect(mesConsultado).toBe("2026-10");
    expect(resultado.mes).toBe("2026-10");

    expect(() => useCase.ventasDelMes("2026-13")).toThrow(RangeError);
  });
});

describe("ReportesController", () => {
  test("envía la fecha del query ?fecha=YYYY-MM-DD al caso de uso", async () => {
    let fechaRecibida: string | undefined;
    const useCase = new ConsultarReportesUseCase(
      crearRepoMock({
        ventasDelDia: async (fecha?: string) => {
          fechaRecibida = fecha;
          return reporteDePrueba(fecha ?? "");
        },
      }),
      () => new Date("2026-11-19T23:30:00-03:00"),
    );
    const controller = new ReportesController(useCase);
    const { res, estado } = crearResponseMock();

    await controller.ventasDia({ query: { fecha: "2026-11-16" } } as unknown as Request, res);

    expect(fechaRecibida).toBe("2026-11-16");
    expect(estado.statusCode).toBe(200);
    expect(estado.body).toEqual(reporteDePrueba("2026-11-16"));
  });

  test("responde 400 cuando el parámetro ?fecha es inválido", async () => {
    const useCase = new ConsultarReportesUseCase(crearRepoMock());
    const controller = new ReportesController(useCase);
    const { res, estado } = crearResponseMock();

    await controller.ventasDia({ query: { fecha: "16/11/2026" } } as unknown as Request, res);

    expect(estado.statusCode).toBe(400);
    expect(estado.body).toEqual({ error: "La fecha debe tener formato YYYY-MM-DD." });
  });

  test("soporta el endpoint mensual (?mes=YYYY-MM) y la variante ?periodo=mes&mes=YYYY-MM", async () => {
    const mesesRecibidos: Array<string | undefined> = [];
    const useCase = new ConsultarReportesUseCase(
      crearRepoMock({
        ventasDelMes: async (mes?: string) => {
          mesesRecibidos.push(mes);
          return reporteMensualDePrueba(mes ?? "");
        },
      }),
      () => new Date("2026-11-30T23:30:00-03:00"),
    );
    const controller = new ReportesController(useCase);

    const r1 = crearResponseMock();
    await controller.ventasMensuales({ query: { mes: "2026-11" } } as unknown as Request, r1.res);
    expect(r1.estado.statusCode).toBe(200);
    expect(r1.estado.body).toEqual(reporteMensualDePrueba("2026-11"));

    const r2 = crearResponseMock();
    await controller.ventasDia(
      { query: { periodo: "mes", mes: "2026-10" } } as unknown as Request,
      r2.res,
    );
    expect(r2.estado.statusCode).toBe(200);
    expect(r2.estado.body).toEqual(reporteMensualDePrueba("2026-10"));

    expect(mesesRecibidos).toEqual(["2026-11", "2026-10"]);
  });

  test("responde 400 cuando el parámetro ?mes es inválido", async () => {
    const useCase = new ConsultarReportesUseCase(crearRepoMock());
    const controller = new ReportesController(useCase);
    const { res, estado } = crearResponseMock();

    await controller.ventasMensuales({ query: { mes: "2026-13" } } as unknown as Request, res);

    expect(estado.statusCode).toBe(400);
    expect(estado.body).toEqual({ error: "El mes 2026-13 no es un mes válido." });
  });
});

describe("ReportesRepository (unit)", () => {
  test("consulta venta.fecha_hora y cobro_orden.fecha con AT TIME ZONE de Argentina y fecha por defecto a las 23:30 hs", async () => {
    let sqlEjecutado = "";
    let parametrosRecibidos: unknown[] | undefined;

    const poolMock = {
      query: async (sql: string, params?: unknown[]) => {
        sqlEjecutado = sql;
        parametrosRecibidos = params;
        return {
          rows: [
            {
              fecha: String(params?.[0] ?? ""),
              cantidad_ventas: 1,
              total: "2500.00",
              efectivo: "2500.00",
              tarjeta_credito: "0.00",
              transferencia: "0.00",
            },
          ],
        };
      },
    } as unknown as Pool;

    const repo = new ReportesRepository(
      poolMock,
      () => new Date("2026-11-19T23:30:00-03:00"),
    );

    const hoyNocturno = await repo.ventasDelDia();
    expect(parametrosRecibidos).toEqual(["2026-11-19"]);
    expect(hoyNocturno.fecha).toBe("2026-11-19");
    expect(sqlEjecutado).toContain(`fecha_hora AT TIME ZONE '${ZONA_HORARIA_ARGENTINA}'`);
    expect(sqlEjecutado).toContain(`c.fecha AT TIME ZONE '${ZONA_HORARIA_ARGENTINA}'`);

    const diaAnterior = await repo.ventasDelDia("2026-11-16");
    expect(parametrosRecibidos).toEqual(["2026-11-16"]);
    expect(diaAnterior.fecha).toBe("2026-11-16");
  });

  test("unifica venta y cobro_orden en ventasDelMes usando America/Argentina/Tucuman y respeta cierre de mes nocturno UTC-3", async () => {
    let sqlEjecutado = "";
    let parametrosRecibidos: unknown[] | undefined;

    const poolMock = {
      query: async (sql: string, params?: unknown[]) => {
        sqlEjecutado = sql;
        parametrosRecibidos = params;
        return {
          rows: [
            {
              mes: String(params?.[0] ?? ""),
              cantidad_operaciones: 4,
              total: "35000.00",
              efectivo: "15000.00",
              tarjeta_credito: "12000.00",
              transferencia: "8000.00",
            },
          ],
        };
      },
    } as unknown as Pool;

    const repo = new ReportesRepository(
      poolMock,
      () => new Date("2026-11-30T23:30:00-03:00"),
    );

    const mesActualNocturno = await repo.ventasDelMes();
    expect(parametrosRecibidos).toEqual(["2026-11"]);
    expect(mesActualNocturno).toEqual({
      mes: "2026-11",
      cantidadOperaciones: 4,
      total: 35_000,
      efectivo: 15_000,
      tarjetaCredito: 12_000,
      transferencia: 8_000,
    });
    expect(sqlEjecutado).toContain(`v.fecha_hora AT TIME ZONE '${ZONA_HORARIA_ARGENTINA}'`);
    expect(sqlEjecutado).toContain(`c.fecha AT TIME ZONE '${ZONA_HORARIA_ARGENTINA}'`);
    expect(sqlEjecutado).toContain("UNION ALL");

    const mesEspecifico = await repo.ventasDelMes("2026-10");
    expect(parametrosRecibidos).toEqual(["2026-10"]);
    expect(mesEspecifico.mes).toBe("2026-10");
  });
});
