import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PRESENTACION_PORT ?? 4173);
const HOST = process.env.PRESENTACION_HOST ?? "127.0.0.1";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url ?? "/").split("?")[0];
  let relativePath = decodeURIComponent(urlPath === "/" ? "/index.html" : urlPath);

  // Prevent directory traversal outside presentacion/
  const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  let fullPath = path.join(__dirname, safePath);

  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acceso denegado.");
    return;
  }

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(fullPath, "index.html");
  }

  if (!fs.existsSync(fullPath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Recurso no encontrado: ${relativePath}`);
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(fullPath).pipe(res);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[presentacion] El puerto ${PORT} ya está en uso. Podés elegir otro con PRESENTACION_PORT=4174 npm run presentacion`,
    );
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("  ==============================================================");
  console.log("   Nov@ Computación — Sitio de Exposición y Defensa TFI (OFFLINE)");
  console.log("  ==============================================================");
  console.log(`   Presentación : http://localhost:${PORT}`);
  console.log("   Prototipo    : http://localhost:5173  (frontend en vivo)");
  console.log("   API Backend  : http://localhost:3000  (servidor Express)");
  console.log("   Presioná Ctrl+C para detener el servidor.");
  console.log("");
});
