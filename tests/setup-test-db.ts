import { validarBaseDatosPruebas } from "../src/infrastructure/database/pg-config";

process.env.NODE_ENV = "test";
process.env.PGDATABASE = validarBaseDatosPruebas(process.env);
