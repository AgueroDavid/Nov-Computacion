import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function readDoc(relPath) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`No se encontró el documento requerido: ${relPath}`);
  }
  return fs.readFileSync(fullPath, "utf8");
}

function readImageDataUri(relPath, mimeType = "image/png") {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`No se encontró la imagen requerida: ${relPath}`);
  }
  const base64 = fs.readFileSync(fullPath).toString("base64");
  return `data:${mimeType};base64,${base64}`;
}

function copyVendorBundles() {
  const vendorDir = path.join(__dirname, "vendor");
  fs.mkdirSync(vendorDir, { recursive: true });

  const mermaidSrc = path.join(__dirname, "node_modules", "mermaid", "dist", "mermaid.min.js");
  const markedCandidates = [
    path.join(__dirname, "node_modules", "marked", "marked.min.js"),
    path.join(__dirname, "node_modules", "marked", "lib", "marked.umd.js"),
  ];
  const markedSrc = markedCandidates.find((p) => fs.existsSync(p));

  if (!fs.existsSync(mermaidSrc)) {
    throw new Error(`No se encontró mermaid.min.js en ${mermaidSrc}. Ejecutá npm --prefix presentacion install.`);
  }
  if (!markedSrc) {
    throw new Error(`No se encontró el bundle UMD de marked en presentacion/node_modules/marked.`);
  }

  fs.copyFileSync(mermaidSrc, path.join(vendorDir, "mermaid.min.js"));
  fs.copyFileSync(markedSrc, path.join(vendorDir, "marked.min.js"));
  console.log("[sync] Bundles locales copiados a presentacion/vendor/");
}

function buildContentBundle() {
  const docs = {
    readmeDocs: readDoc("docs/README.md"),
    empresa: readDoc("docs/empresa/documento_empresa.md"),
    vision: readDoc("docs/requisitos/documento_vision.md"),
    especificacion: readDoc("docs/requisitos/especificacion_complementaria.md"),
    tercerAvance: readDoc("docs/casos_de_uso/tercer_avance_tfi.md"),
    modeloBaseDatos: readDoc("docs/arquitectura/modelo_base_datos.md"),
    viabilidad: readDoc("docs/viabilidad/informe_viabilidad.md"),
    glosario: readDoc("docs/glosario/glosario_diccionario.md"),
    anexos: readDoc("docs/anexos/conclusion_y_anexos.md"),
  };

  const assets = {
    "diagrama_limite_alcance.svg": readDoc("docs/empresa/diagrama_limite_alcance.svg"),
    "diagrama_organigrama.svg": readDoc("docs/empresa/diagrama_organigrama.svg"),
    "diagrama_bpd.svg": readDoc("docs/empresa/diagrama_bpd.svg"),
    "diagrama_vision_general.svg": readDoc("docs/requisitos/diagrama_vision_general.svg"),
    "diagrama_proceso_venta.svg": readDoc("docs/requisitos/diagrama_proceso_venta.svg"),
    "diagrama_casos_de_uso.svg": readDoc("docs/casos_de_uso/diagrama_casos_de_uso.svg"),
    "01_identificacion_operador.png": readImageDataUri("docs/casos_de_uso/prototipos/01_identificacion_operador.png"),
    "02_punto_de_venta.png": readImageDataUri("docs/casos_de_uso/prototipos/02_punto_de_venta.png"),
    "03_servicio_tecnico.png": readImageDataUri("docs/casos_de_uso/prototipos/03_servicio_tecnico.png"),
    "04_productos_inventario.png": readImageDataUri("docs/casos_de_uso/prototipos/04_productos_inventario.png"),
    "05_gestion_personal.png": readImageDataUri("docs/casos_de_uso/prototipos/05_gestion_personal.png"),
    "06_dashboard_gerencia.png": readImageDataUri("docs/casos_de_uso/prototipos/06_dashboard_gerencia.png"),
    "diagrama_modelo_dominio.svg": readDoc("docs/casos_de_uso/diagrama_modelo_dominio.svg"),
    "dss_registrar_venta.svg": readDoc("docs/casos_de_uso/dss_registrar_venta.svg"),
    "dss_ingreso_equipo.svg": readDoc("docs/casos_de_uso/dss_ingreso_equipo.svg"),
    "dss_entrega_equipo.svg": readDoc("docs/casos_de_uso/dss_entrega_equipo.svg"),
    "diagrama_estados_venta.svg": readDoc("docs/casos_de_uso/diagrama_estados_venta.svg"),
    "diagrama_estados_orden.svg": readDoc("docs/casos_de_uso/diagrama_estados_orden.svg"),
    "modelo_analisis_general.svg": readDoc("docs/casos_de_uso/modelo_analisis_general.svg"),
    "gantt_estimacion.svg": readDoc("docs/viabilidad/gantt_estimacion.svg"),
    "gantt_real.svg": readDoc("docs/viabilidad/gantt_real.svg"),
  };

  const metadata = {
    generatedAt: new Date().toISOString(),
    version: "AS-TFI-ENTREGA FINAL 1.0 (v2.5)",
    sources: [
      "docs/README.md",
      "docs/empresa/documento_empresa.md",
      "docs/empresa/diagrama_limite_alcance.svg",
      "docs/empresa/diagrama_organigrama.svg",
      "docs/empresa/diagrama_bpd.svg",
      "docs/requisitos/documento_vision.md",
      "docs/requisitos/diagrama_vision_general.svg",
      "docs/requisitos/especificacion_complementaria.md",
      "docs/requisitos/diagrama_proceso_venta.svg",
      "docs/casos_de_uso/tercer_avance_tfi.md",
      "docs/casos_de_uso/diagrama_casos_de_uso.svg",
      "docs/casos_de_uso/prototipos/01_identificacion_operador.png",
      "docs/casos_de_uso/prototipos/02_punto_de_venta.png",
      "docs/casos_de_uso/prototipos/03_servicio_tecnico.png",
      "docs/casos_de_uso/prototipos/04_productos_inventario.png",
      "docs/casos_de_uso/prototipos/05_gestion_personal.png",
      "docs/casos_de_uso/prototipos/06_dashboard_gerencia.png",
      "docs/casos_de_uso/diagrama_modelo_dominio.svg",
      "docs/casos_de_uso/dss_registrar_venta.svg",
      "docs/casos_de_uso/dss_ingreso_equipo.svg",
      "docs/casos_de_uso/dss_entrega_equipo.svg",
      "docs/casos_de_uso/diagrama_estados_venta.svg",
      "docs/casos_de_uso/diagrama_estados_orden.svg",
      "docs/casos_de_uso/modelo_analisis_general.svg",
      "docs/arquitectura/modelo_base_datos.md",
      "docs/viabilidad/informe_viabilidad.md",
      "docs/viabilidad/gantt_estimacion.svg",
      "docs/viabilidad/gantt_real.svg",
      "docs/glosario/glosario_diccionario.md",
      "docs/anexos/conclusion_y_anexos.md",
    ],
  };

  const dataDir = path.join(__dirname, "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const payload =
    "// Archivo autogenerado por presentacion/build-content.mjs desde docs/.\n" +
    "// Permite operar 100% offline incluso abriendo presentacion/index.html por file:// sin CORS.\n" +
    `window.NOVA_DOCS = ${JSON.stringify(docs, null, 2)};\n` +
    `window.NOVA_ASSETS = ${JSON.stringify(assets, null, 2)};\n` +
    `window.NOVA_META = ${JSON.stringify(metadata, null, 2)};\n`;

  fs.writeFileSync(path.join(dataDir, "content.js"), payload, "utf8");
  console.log("[sync] Contenido sincronizado en presentacion/data/content.js");
}

copyVendorBundles();
buildContentBundle();
