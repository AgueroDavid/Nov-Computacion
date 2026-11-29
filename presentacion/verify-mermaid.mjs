import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

// En Node puro (sin DOM), DOMPurify no recibe window.document y exporta una fábrica
// sin .addHook/.sanitize. Este shim permite ejecutar el parser real de Mermaid en Node
// sin dependencias extra para validar la sintaxis de todos los diagramas.
import DOMPurify from "./node_modules/dompurify/dist/purify.es.mjs";
if (typeof DOMPurify.addHook !== "function") {
  DOMPurify.addHook = () => {};
}
if (typeof DOMPurify.sanitize !== "function") {
  DOMPurify.sanitize = (html) => String(html ?? "");
}

const { default: mermaid } = await import("./node_modules/mermaid/dist/mermaid.core.mjs");
mermaid.initialize({ startOnLoad: false, securityLevel: "loose" });

const DOC_FILES = [
  "docs/empresa/documento_empresa.md",
  "docs/requisitos/documento_vision.md",
  "docs/requisitos/especificacion_complementaria.md",
  "docs/casos_de_uso/tercer_avance_tfi.md",
  "docs/arquitectura/modelo_base_datos.md",
  "docs/viabilidad/informe_viabilidad.md",
];

function extractMermaidBlocks(markdown, sourceName) {
  const regex = /```mermaid\s*\n([\s\S]*?)```/g;
  const blocks = [];
  let match;
  let index = 0;
  while ((match = regex.exec(markdown)) !== null) {
    index += 1;
    blocks.push({
      source: sourceName,
      index,
      code: match[1].trim(),
    });
  }
  return blocks;
}

const EXTRA_BLOCKS = [
  {
    source: "presentacion/app.js (Estados OrdenTrabajo)",
    index: 1,
    code: [
      "stateDiagram-v2",
      "    direction LR",
      "",
      '    state "PENDIENTE" as PENDIENTE',
      '    state "EN_REPARACION" as EN_REPARACION',
      "    EN_REPARACION : registrarDiagnostico(diag, presup)",
      "    EN_REPARACION : agregarRepuesto(prod, cant) [ACID]",
      "",
      '    state "FINALIZADO" as FINALIZADO',
      "    FINALIZADO : Bloqueado (inmutable)",
      "",
      '    state "ENTREGADO" as ENTREGADO',
      "",
      "    [*] --> PENDIENTE : registrarIngreso()<br/>/ vendedor",
      "    PENDIENTE --> EN_REPARACION : iniciarReparacion()<br/>/ técnico",
      "    EN_REPARACION --> FINALIZADO : finalizar(manoObra > 0)<br/>/ sella costo total",
      "    FINALIZADO --> ENTREGADO : entregar(vendedor, pago)<br/>/ cobro_orden [ACID]",
      "    ENTREGADO --> [*]",
    ].join("\n"),
  },
  {
    source: "presentacion/app.js (Clean Architecture)",
    index: 2,
    code: [
      "flowchart LR",
      '    UI["Frontend SPA<br/>React 19 + Vite + Tailwind<br/>(Puerto 5173)"] -->|Axios HTTP JSON| API["Presentación API<br/>Express 5 Controllers & Routes<br/>src/api (Puerto 3000)"]',
      '    API --> APP["Aplicación<br/>22 Casos de Uso + Puertos<br/>src/application"]',
      '    APP --> CORE["Dominio Puro<br/>Entidades + Máquina de Estados + Dinero<br/>src/core"]',
      '    INFRA["Infraestructura<br/>6 Repositorios PostgreSQL (ACID)<br/>src/infrastructure"] -.->|Implementa puertos| APP',
      '    INFRA --> DB[("PostgreSQL 15<br/>nova_db (Puerto 5432)<br/>TZ America/Argentina/Tucuman")]',
    ].join("\n"),
  },
];

const allBlocks = [];
for (const rel of DOC_FILES) {
  const full = path.join(ROOT, rel);
  const content = fs.readFileSync(full, "utf8");
  allBlocks.push(...extractMermaidBlocks(content, rel));
}
allBlocks.push(...EXTRA_BLOCKS);

console.log(`Verificando ${allBlocks.length} diagramas Mermaid con el parser oficial...\n`);

let failures = 0;
for (const block of allBlocks) {
  const firstLine = block.code.split("\n")[0];
  try {
    await mermaid.parse(block.code);
    console.log(`  [OK] ${block.source} #${block.index} (${firstLine})`);
  } catch (err) {
    failures += 1;
    console.error(`  [ERROR] ${block.source} #${block.index} (${firstLine}):`);
    console.error(`          ${err?.message || err}`);
  }
}

console.log("");
if (failures > 0) {
  console.error(`Fallaron ${failures} de ${allBlocks.length} diagramas.`);
  process.exit(1);
}
console.log(`Todos los diagramas (${allBlocks.length}/${allBlocks.length}) compilan sin errores de sintaxis.`);
