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
    vision: readDoc("docs/requisitos/documento_vision.md"),
    especificacion: readDoc("docs/requisitos/especificacion_complementaria.md"),
    tercerAvance: readDoc("docs/casos_de_uso/tercer_avance_tfi.md"),
    modeloBaseDatos: readDoc("docs/arquitectura/modelo_base_datos.md"),
    readme: fs.existsSync(path.join(ROOT, "README.md")) ? readDoc("README.md") : "",
  };

  const metadata = {
    generatedAt: new Date().toISOString(),
    sources: [
      "docs/requisitos/documento_vision.md",
      "docs/requisitos/especificacion_complementaria.md",
      "docs/casos_de_uso/tercer_avance_tfi.md",
      "docs/arquitectura/modelo_base_datos.md",
      "README.md",
    ],
  };

  const dataDir = path.join(__dirname, "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const payload =
    "// Archivo autogenerado por presentacion/build-content.mjs desde docs/.\n" +
    "// Permite operar 100% offline incluso abriendo presentacion/index.html por file:// sin CORS.\n" +
    `window.NOVA_DOCS = ${JSON.stringify(docs, null, 2)};\n` +
    `window.NOVA_META = ${JSON.stringify(metadata, null, 2)};\n`;

  fs.writeFileSync(path.join(dataDir, "content.js"), payload, "utf8");
  console.log("[sync] Contenido sincronizado en presentacion/data/content.js");
}

copyVendorBundles();
buildContentBundle();
