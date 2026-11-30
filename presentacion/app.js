(function () {
  "use strict";

  // =========================================================================
  // CONFIGURACIÓN EDITABLE DE PORTADA Y PROTOTIPO
  // =========================================================================
  const PORTADA_DEFAULTS = {
    catedra: "Universidad Tecnológica Nacional – FRT · Análisis de Sistemas de Información",
    comision: "2K04 · Año 2026",
    docentes: "Liliana Del Prado, Sandra Rodríguez",
    fecha: "27 de noviembre de 2026 (v2.5)",
    integrantes: [
      "Gomez Ximena — Legajo 60442",
      "Gonzalez Axel Ayrton — Legajo 60313",
      "Soto Antonella — Legajo 64434",
      "Agüero Angel David — Legajo 46228",
    ],
  };

  const DEFAULT_PROTOTYPE_URL = "http://localhost:5173";

  const STORAGE_KEYS = {
    theme: "nova_pres_theme",
    fontSize: "nova_pres_fontsize",
    protoUrl: "nova_pres_proto_url",
    portada: "nova_pres_portada_v2",
    projectorSession: "nova_pres_projector_mode",
  };
  let projectorToastTimer = null;

  // Almacén de diagramas Mermaid (id -> { source, title })
  const diagramRegistry = new Map();
  let diagramCounter = 0;
  let searchIndex = [];

  // Estado del Lightbox
  const modalState = {
    open: false,
    scale: 1,
    fitScale: 1,
    baseWidth: 800,
    baseHeight: 500,
    svgEl: null,
    tx: 0,
    ty: 0,
    dragging: false,
    startX: 0,
    startY: 0,
  };

  // =========================================================================
  // UTILIDADES
  // =========================================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeText(str) {
    return String(str)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function createDiagramPlaceholder(source, title) {
    diagramCounter += 1;
    const id = `nova-diagram-${diagramCounter}`;
    const cleanSource = source.trim();
    const label = title || inferDiagramTitle(cleanSource, diagramCounter);
    diagramRegistry.set(id, { type: "mermaid", source: cleanSource, title: label });

    return (
      `<div class="diagram-card" data-diagram-card="${id}">` +
      `  <div class="diagram-header">` +
      `    <span class="diagram-title">${escapeHtml(label)}</span>` +
      `    <button class="btn-ghost sm btn-expand-diagram" type="button" data-expand-id="${id}">Ampliar / Pantalla completa</button>` +
      `  </div>` +
      `  <div class="diagram-viewport" id="${id}" data-expand-id="${id}" title="Clic para ampliar en pantalla completa">` +
      `    <span style="color: var(--text-muted); font-size: 0.88rem;">Renderizando diagrama SVG offline…</span>` +
      `  </div>` +
      `</div>`
    );
  }

  function createInlineSvgDiagramCard(svgMarkup, title) {
    diagramCounter += 1;
    const id = `nova-diagram-${diagramCounter}`;
    const cleanSvg = svgMarkup.trim();
    const label = title || `Diagrama #${diagramCounter}`;
    diagramRegistry.set(id, { type: "svg", source: cleanSvg, title: label });

    return (
      `<div class="diagram-card" data-diagram-card="${id}">` +
      `  <div class="diagram-header">` +
      `    <span class="diagram-title">${escapeHtml(label)}</span>` +
      `    <button class="btn-ghost sm btn-expand-diagram" type="button" data-expand-id="${id}">Ampliar / Pantalla completa</button>` +
      `  </div>` +
      `  <div class="diagram-viewport" id="${id}" data-expand-id="${id}" title="Clic para ampliar en pantalla completa">` +
      `    ${cleanSvg}` +
      `  </div>` +
      `</div>`
    );
  }

  function createImageDiagramCard(src, title) {
    diagramCounter += 1;
    const id = `nova-diagram-${diagramCounter}`;
    const label = title || `Imagen #${diagramCounter}`;
    diagramRegistry.set(id, { type: "image", src, title: label });

    return (
      `<figure class="diagram-card prototype-card" data-diagram-card="${id}">` +
      `  <div class="diagram-header">` +
      `    <span class="diagram-title">${escapeHtml(label)}</span>` +
      `    <button class="btn-ghost sm btn-expand-diagram" type="button" data-expand-id="${id}">Ampliar / Pantalla completa</button>` +
      `  </div>` +
      `  <div class="diagram-viewport prototype-viewport" id="${id}" data-expand-id="${id}" title="Clic para ampliar en pantalla completa">` +
      `    <img class="prototype-img" src="${escapeHtml(src)}" alt="${escapeHtml(label)}" loading="lazy" />` +
      `  </div>` +
      `</figure>`
    );
  }

  function inferDiagramTitle(code, index) {
    const first =
      code
        .split("\n")
        .map((line) => line.trim())
        .find((line) => line.length > 0 && !line.startsWith("%%")) || "";
    if (first.startsWith("erDiagram")) return "Diagrama Entidad-Relación (PostgreSQL 15)";
    if (first.startsWith("classDiagram")) return "Modelo de Dominio — Nov@ Computación";
    if (first.startsWith("stateDiagram")) return "Diagrama de Transición de Estados";
    if (first.startsWith("sequenceDiagram")) return "Diagrama de Secuencia del Sistema (DSS)";
    if (first.startsWith("gantt")) {
      const titleMatch = code.match(/^\s*title\s+(.+)$/m);
      return titleMatch ? `Gantt — ${titleMatch[1].trim()}` : "Diagrama de Gantt del Proyecto";
    }
    if (code.includes("Gerencia General") && code.includes("Atención al Cliente")) {
      return "Organigrama de Nov@ Computación (4 niveles · 7 integrantes)";
    }
    if (code.includes("Generar OST") && code.includes("Diagnóstico Profundo")) {
      return "BPD — Servicio Técnico Integrado (4 carriles)";
    }
    if (code.includes("Gestión de pago") && code.includes("Inventario")) {
      return "Visión General del Producto — Sistema de Ventas N.C.";
    }
    if (code.includes("Módulo de Ventas") && code.includes("Módulo Servicio Técnico")) {
      return "Arquitectura General del Sistema Unificado";
    }
    if (code.includes("subgraph SISTEMA") && code.includes("subgraph VENDEDOR")) {
      return "Flujo del Proceso de Venta";
    }
    if (code.includes("Sistema de gestión de ventas y servicios")) {
      return "Diagrama de Casos de Uso";
    }
    return `Diagrama #${index}`;
  }

  function renderMarkdown(mdText, diagramTitleOverride) {
    if (typeof window.marked === "undefined") {
      return `<pre>${escapeHtml(mdText)}</pre>`;
    }

    const renderer = new window.marked.Renderer();

    renderer.code = function (tokenOrCode, maybeLang) {
      const code = typeof tokenOrCode === "object" ? tokenOrCode.text : tokenOrCode;
      const lang = (typeof tokenOrCode === "object" ? tokenOrCode.lang : maybeLang) || "";
      if (lang.trim().toLowerCase() === "mermaid") {
        return createDiagramPlaceholder(code, diagramTitleOverride);
      }
      return `<pre><code>${escapeHtml(code)}</code></pre>`;
    };

    renderer.paragraph = function (tokenOrText) {
      if (
        typeof tokenOrText === "object" &&
        Array.isArray(tokenOrText.tokens) &&
        tokenOrText.tokens.length === 1 &&
        tokenOrText.tokens[0].type === "image"
      ) {
        const img = tokenOrText.tokens[0];
        const fileName = (img.href || "").replace(/^\.?\//, "").split("/").pop();
        const asset = window.NOVA_ASSETS && fileName ? window.NOVA_ASSETS[fileName] : null;
        if (asset) {
          if (typeof asset === "string" && asset.startsWith("data:image/")) {
            return createImageDiagramCard(asset, diagramTitleOverride || img.text);
          }
          return createInlineSvgDiagramCard(
            asset,
            diagramTitleOverride || img.text,
          );
        }
      }
      const content =
        typeof tokenOrText === "object"
          ? this.parser.parseInline(tokenOrText.tokens)
          : tokenOrText;
      return `<p>${content}</p>\n`;
    };

    renderer.image = function (tokenOrHref, maybeTitle, maybeText) {
      const href = (typeof tokenOrHref === "object" ? tokenOrHref.href : tokenOrHref) || "";
      const text = (typeof tokenOrHref === "object" ? tokenOrHref.text : maybeText) || "";
      const fileName = href.replace(/^\.?\//, "").split("/").pop();
      const asset = window.NOVA_ASSETS && fileName ? window.NOVA_ASSETS[fileName] : null;
      if (asset) {
        if (typeof asset === "string" && asset.startsWith("data:image/")) {
          return createImageDiagramCard(asset, diagramTitleOverride || text);
        }
        return createInlineSvgDiagramCard(asset, diagramTitleOverride || text);
      }
      return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}" />`;
    };

    const rawHtml = window.marked.parse(mdText, {
      renderer,
      gfm: true,
      breaks: false,
    });

    // Envolver tablas en .table-wrap para scroll horizontal limpio en proyector
    return rawHtml
      .replace(/<table>/g, '<div class="table-wrap"><table>')
      .replace(/<\/table>/g, "</table></div>");
  }

  // =========================================================================
  // PARSEO ESTRUCTURADO DEL 3ER AVANCE (SECCIÓN 3: MODELADO UML)
  // =========================================================================
  function extractSection(text, startPattern, endPattern) {
    const startMatch = text.match(startPattern);
    if (!startMatch) return "";
    const startIdx = startMatch.index;
    const rest = text.slice(startIdx);
    if (!endPattern) return rest.trim();
    const afterHeading = rest.slice(startMatch[0].length);
    const endMatch = afterHeading.match(endPattern);
    if (!endMatch) return rest.trim();
    return rest.slice(0, startMatch[0].length + endMatch.index).trim();
  }

  function buildUmlSection(md) {
    const container = document.getElementById("uml-container");
    if (!container) return;

    const cu1 = extractSection(
      md,
      /#### Caso de uso: Registrar venta/i,
      /\n---\s*\n\s*#### Caso de uso: Registrar ingreso de equipo/i,
    );
    const cu2 = extractSection(
      md,
      /#### Caso de uso: Registrar ingreso de equipo/i,
      /\n---\s*\n\s*#### Caso de uso: Registrar entrega de equipo y cobro del servicio/i,
    );
    const cu3 = extractSection(
      md,
      /#### Caso de uso: Registrar entrega de equipo y cobro del servicio/i,
      /\n### 2\. Diagrama de casos de uso/i,
    );

    const diagCu = extractSection(
      md,
      /### 2\. Diagrama de casos de uso/i,
      /\n(?:### 3\.?\s*Prototipos no operacionales|---\s*\n\s*## Fase de elaboración)/i,
    );

    const prototiposRaw = extractSection(
      md,
      /### 3\.?\s*Prototipos no operacionales/i,
      /\n---\s*\n\s*## Fase de elaboración/i,
    );
    const prototipos = prototiposRaw
      .replace(/^\*Prototipo \d+ — .+\*\s*$/gm, "")
      .trim();

    const dominio = extractSection(
      md,
      /### 1\. Modelo del Dominio/i,
      /\n---\s*\n\s*### 2\. Diagramas de Secuencia del Sistema/i,
    );

    const dss1 = extractSection(
      md,
      /#### Escenario: Registrar Venta/i,
      /\n#### Escenario: Registrar Ingreso de Equipo/i,
    );
    const dss2 = extractSection(
      md,
      /#### Escenario: Registrar Ingreso de Equipo/i,
      /\n(?:#### Escenario:|---\s*\n\s*### 3\. Contratos de Operación)/i,
    );
    const dss3 = extractSection(
      md,
      /#### Escenario: Registrar Entrega del Equipo y Cobro del Servicio/i,
      /\n(?:#### Escenario:|---\s*\n\s*### 3\. Contratos de Operación)/i,
    );

    const contratosAll = extractSection(
      md,
      /### 3\. Contratos de Operación/i,
      /\n---\s*\n\s*### 4\. Diagrama de Transición de Estados: Venta/i,
    );

    const coVenta = extractSection(
      contratosAll,
      /#### Caso de Uso: Registrar Venta/i,
      /\n#### Caso de Uso: Registrar Ingreso de Equipo/i,
    );
    const coIngreso = extractSection(
      contratosAll,
      /#### Caso de Uso: Registrar Ingreso de Equipo/i,
      /\n#### Caso de Uso: Registrar Entrega de Equipo y Cobro del Servicio/i,
    );
    const coEntrega = extractSection(
      contratosAll,
      /#### Caso de Uso: Registrar Entrega de Equipo y Cobro del Servicio/i,
      null,
    );

    const estadosVenta = extractSection(
      md,
      /### 4\. Diagrama de Transición de Estados: Venta/i,
      /\n(?:#### Diagrama de Transición de Estados: Orden de Trabajo|---\s*\n\s*### 5\. Modelo de Análisis)/i,
    );

    const estadosOrdenSection = extractSection(
      md,
      /#### Diagrama de Transición de Estados: Orden de Trabajo/i,
      /\n---\s*\n\s*### 5\. Modelo de Análisis/i,
    );

    const modeloAnalisisAll = extractSection(
      md,
      /### 5\. Modelo de Análisis/i,
      null,
    );

    const estadosOrdenMd = estadosOrdenSection
      ? estadosOrdenSection.replace(
          /^#### Diagrama de Transición de Estados: Orden de Trabajo/im,
          "### 4.2 Diagrama de Transición de Estados: Orden de Trabajo",
        )
      : [
          "### 4.2 Diagrama de Transición de Estados: Orden de Trabajo",
          "",
          "![Diagrama de Transición de Estados — Orden de Trabajo](./diagrama_estados_orden.svg)",
        ].join("\n");

    const blocks = [
      { id: "cu-registrar-venta", group: "casos-uso", badge: "CU 1 · Punto de Venta", md: cu1 },
      { id: "cu-ingreso-equipo", group: "casos-uso", badge: "CU 2 · Recepción Técnica", md: cu2 },
      { id: "cu-entrega-cobro", group: "casos-uso", badge: "CU 3 · Cierre y Cobro", md: cu3 },
      {
        id: "uml-diagrama-cu",
        group: "diagrama-cu",
        badge: "Fase de Inicio · UML",
        md: diagCu,
        diagramTitle: "Diagrama de Casos de Uso — Sistema de Ventas y Servicio Técnico",
      },
      {
        id: "uml-prototipos",
        group: "prototipos",
        badge: "Fase de Inicio · Prototipos UI (6)",
        md: prototipos,
      },
      {
        id: "uml-modelo-dominio",
        group: "modelo-dominio",
        badge: "Fase de Elaboración · UML",
        md: dominio,
        diagramTitle: "Modelo de Dominio — Entidades, Atributos y Multiplicidades",
      },
      {
        id: "dss-venta",
        group: "dss",
        badge: "DSS 1 · Secuencia del Sistema",
        md: dss1,
        diagramTitle: "DSS — Escenario: Registrar Venta",
      },
      {
        id: "dss-ingreso",
        group: "dss",
        badge: "DSS 2 · Secuencia del Sistema",
        md: dss2,
        diagramTitle: "DSS — Escenario: Registrar Ingreso de Equipo",
      },
      {
        id: "dss-entrega",
        group: "dss",
        badge: "DSS 3 · Secuencia del Sistema",
        md: dss3,
        diagramTitle: "DSS — Escenario: Registrar Entrega y Cobro del Servicio",
      },
      {
        id: "co-venta",
        group: "contratos",
        badge: "Contratos CO1–CO4 · Registrar Venta",
        md: `### 3. Contratos de Operación (CO1 – CO4)\n\n${coVenta}`,
      },
      {
        id: "co-ingreso",
        group: "contratos",
        badge: "Contratos CO5–CO8 · Ingreso de Equipo",
        md: `### 3. Contratos de Operación (CO5 – CO8)\n\n${coIngreso}`,
      },
      {
        id: "co-entrega",
        group: "contratos",
        badge: "Contratos CO9–CO12 · Entrega y Cobro",
        md: `### 3. Contratos de Operación (CO9 – CO12)\n\n${coEntrega}`,
      },
      {
        id: "uml-estados-venta",
        group: "estados",
        badge: "Máquina de Estados · Venta",
        md: estadosVenta,
        diagramTitle: "Diagrama de Transición de Estados — Venta",
      },
      {
        id: "uml-estados-orden",
        group: "estados",
        badge: "Máquina de Estados · Orden de Trabajo",
        md: estadosOrdenMd,
        diagramTitle: "Diagrama de Transición de Estados — Orden de Trabajo",
      },
      {
        id: "ma-general",
        group: "modelo-analisis",
        badge: "Modelo de Análisis General",
        md: modeloAnalisisAll,
        diagramTitle: "Modelo de Análisis General — Nov@ Computación",
      },
    ];

    container.innerHTML = blocks
      .map(
        (b) =>
          `<article id="${b.id}" class="content-card markdown-body" data-uml-panel="${b.group}">` +
          `  <span class="quick-badge">${escapeHtml(b.badge)}</span>` +
          `  ${renderMarkdown(b.md, b.diagramTitle)}` +
          `</article>`,
      )
      .join("\n");

    // Asignar IDs estables a cada contrato individual (CO1..CO12) para navegación y búsqueda directa
    container.querySelectorAll('[data-uml-panel="contratos"] h5').forEach((heading) => {
      const match = heading.textContent?.match(/CO(\d+)/i);
      if (match) {
        heading.id = `contrato-co${match[1]}`;
      }
    });
  }

  function buildDocsContent() {
    const docs = window.NOVA_DOCS;
    if (!docs) {
      console.error("No se encontró window.NOVA_DOCS. Ejecutá: node presentacion/build-content.mjs");
      return;
    }

    const revisionesEl = document.getElementById("portada-revisiones");
    if (revisionesEl && docs.readmeDocs) {
      const revSection = extractSection(
        docs.readmeDocs,
        /## Historial de Revisiones/i,
        /\n---\s*\n\s*## Agradecimientos/i,
      );
      revisionesEl.innerHTML = renderMarkdown(revSection || docs.readmeDocs);
    }

    const empresaEl = document.getElementById("doc-empresa");
    if (empresaEl && docs.empresa) {
      empresaEl.innerHTML = renderMarkdown(docs.empresa);
    }

    const visionEl = document.getElementById("doc-vision");
    if (visionEl) {
      visionEl.innerHTML = renderMarkdown(docs.vision);
    }

    const specEl = document.getElementById("doc-especificacion");
    if (specEl) {
      specEl.innerHTML = renderMarkdown(docs.especificacion);
    }

    buildUmlSection(docs.tercerAvance);

    const viabilidadEl = document.getElementById("doc-viabilidad");
    if (viabilidadEl && docs.viabilidad) {
      viabilidadEl.innerHTML = renderMarkdown(docs.viabilidad);
    }

    const glosarioEl = document.getElementById("doc-glosario");
    if (glosarioEl && docs.glosario) {
      glosarioEl.innerHTML = renderMarkdown(docs.glosario);
    }

    const conclusionesEl = document.getElementById("doc-conclusiones");
    if (conclusionesEl && docs.anexos) {
      const concSection = extractSection(
        docs.anexos,
        /## 1\. Conclusión Final/i,
        /\n---\s*\n\s*## 3\. Anexos/i,
      );
      const concRenamed = (concSection || "").replace(
        /^## 1\. Conclusión Final/im,
        "## 1. Conclusiones",
      );
      conclusionesEl.innerHTML = renderMarkdown(concRenamed);
    }

    const agradecimientosEl = document.getElementById("doc-agradecimientos");
    if (agradecimientosEl && docs.readmeDocs) {
      const agradSection = extractSection(
        docs.readmeDocs,
        /## Agradecimientos/i,
        /\n---\s*\n\s*## Índice de Documentación/i,
      );
      agradecimientosEl.innerHTML = renderMarkdown(agradSection || "");
    }

    const anexosEl = document.getElementById("doc-anexos");
    if (anexosEl && docs.anexos) {
      const anexosOnly = extractSection(docs.anexos, /## 3\. Anexos/i, null);
      const anexosRenamed = (anexosOnly || docs.anexos).replace(
        /^## 3\. Anexos/im,
        "## Anexos",
      );
      anexosEl.innerHTML = renderMarkdown(anexosRenamed);
    }

    const erMount = document.getElementById("er-diagram-mount");
    if (erMount) {
      erMount.innerHTML = renderMarkdown(
        docs.modeloBaseDatos,
        "Diagrama Entidad-Relación Completo — PostgreSQL 15",
      );
    }

    const cleanArchEl = document.getElementById("clean-arch-diagram");
    if (cleanArchEl) {
      const cleanArchMd = [
        "```mermaid",
        "flowchart LR",
        '    UI["Frontend SPA<br/>React 19 + Vite + Tailwind<br/>(Puerto 5173)"] -->|Axios HTTP JSON| API["Presentación API<br/>Express 5 Controllers & Routes<br/>src/api (Puerto 3000)"]',
        '    API --> APP["Aplicación<br/>22 Casos de Uso + Puertos<br/>src/application"]',
        '    APP --> CORE["Dominio Puro<br/>Entidades + Máquina de Estados + Dinero<br/>src/core"]',
        '    INFRA["Infraestructura<br/>6 Repositorios PostgreSQL (ACID)<br/>src/infrastructure"] -.->|Implementa puertos| APP',
        '    INFRA --> DB[("PostgreSQL 15<br/>nova_db (Puerto 5432)<br/>TZ America/Argentina/Tucuman")]',
        "```",
      ].join("\n");
      cleanArchEl.innerHTML = renderMarkdown(
        cleanArchMd,
        "Clean Architecture — Flujo de Dependencias en Nov@ Computación",
      );
    }

    const stamp = document.getElementById("sync-stamp");
    if (stamp && window.NOVA_META?.generatedAt) {
      const fecha = new Date(window.NOVA_META.generatedAt).toLocaleString("es-AR");
      stamp.textContent = `Documentación sincronizada (${fecha}) · 100% Offline`;
    }
  }

  // =========================================================================
  // RENDERIZADO OFFLINE DE MERMAID
  // =========================================================================
  /**
   * Post-procesado de diagramas de secuencia Mermaid:
   * Centra exactamente cada etiqueta `text.loopText` respecto al recuadro real del bloque `loop`,
   * evitando el corrimiento a la derecha que introduce Mermaid y garantizando un margen mínimo
   * de 10px respecto a la pestaña `polygon.labelBox`.
   */
  function centerSequenceLoopLabels(svg) {
    if (!svg) return;
    const loopTexts = svg.querySelectorAll("text.loopText");
    if (!loopTexts.length) return;

    loopTexts.forEach((loopText) => {
      const group = loopText.closest("g");
      if (!group) return;

      // 1. Medir el ancho horizontal real del recuadro del loop a partir de sus líneas .loopLine
      const loopLines = Array.from(group.querySelectorAll("line.loopLine"));
      let minX = Infinity;
      let maxX = -Infinity;

      loopLines.forEach((line) => {
        const x1 = parseFloat(line.getAttribute("x1"));
        const x2 = parseFloat(line.getAttribute("x2"));
        if (Number.isFinite(x1)) {
          minX = Math.min(minX, x1);
          maxX = Math.max(maxX, x1);
        }
        if (Number.isFinite(x2)) {
          minX = Math.min(minX, x2);
          maxX = Math.max(maxX, x2);
        }
      });

      // Respaldo con getBBox() del grupo si no se pudieron obtener coordenadas de .loopLine
      if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX <= minX) {
        try {
          const gBox = group.getBBox();
          if (gBox && gBox.width > 0) {
            minX = gBox.x;
            maxX = gBox.x + gBox.width;
          }
        } catch {
          return;
        }
      }

      if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX <= minX) return;

      let centerX = (minX + maxX) / 2;

      // 2. Obtener el borde derecho de la pestaña polygon.labelBox
      const labelBox = group.querySelector("polygon.labelBox");
      let labelBoxRight = null;
      if (labelBox) {
        const pointsAttr = (labelBox.getAttribute("points") || "").trim();
        if (pointsAttr) {
          const xs = pointsAttr
            .split(/\s+/)
            .map((pair) => parseFloat(pair.split(",")[0]))
            .filter(Number.isFinite);
          if (xs.length) {
            labelBoxRight = Math.max(...xs);
          }
        }
        if (labelBoxRight === null) {
          try {
            const pBox = labelBox.getBBox();
            if (pBox && pBox.width > 0) {
              labelBoxRight = pBox.x + pBox.width;
            }
          } catch {
            // Ignorar si el SVG aún está oculto
          }
        }
      }

      // 3. Centrar el texto y verificar margen mínimo de seguridad de 10px respecto a la pestaña
      loopText.setAttribute("text-anchor", "middle");
      loopText.style.textAnchor = "middle";

      let textWidth = 0;
      try {
        const tBox = loopText.getBBox();
        if (tBox && tBox.width > 0) {
          textWidth = tBox.width;
        }
      } catch {
        // Ignorar si el elemento está oculto al medir
      }

      if (labelBoxRight !== null) {
        const minAllowedLeft = labelBoxRight + 10;
        if (textWidth > 0) {
          const minCenterX = minAllowedLeft + textWidth / 2;
          if (centerX < minCenterX) {
            centerX = minCenterX;
          }
        } else if (centerX < minAllowedLeft) {
          centerX = minAllowedLeft;
        }
      }

      const finalX = String(Number(centerX.toFixed(2)));
      loopText.setAttribute("x", finalX);
      loopText.querySelectorAll("tspan").forEach((tspan) => {
        tspan.setAttribute("x", finalX);
      });
    });
  }

  async function renderAllMermaid() {
    if (typeof window.mermaid === "undefined") {
      console.error("Mermaid no se cargó desde ./vendor/mermaid.min.js");
      return;
    }

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: isDark ? "dark" : "default",
      fontFamily: "Inter, Segoe UI, system-ui, sans-serif",
      themeVariables: {
        fontSize: "15px",
      },
      flowchart: {
        htmlLabels: false,
        curve: "basis",
        nodeSpacing: 52,
        rankSpacing: 72,
        padding: 20,
        useMaxWidth: true,
      },
      state: {
        dividerMargin: 12,
        padding: 16,
        noteMargin: 14,
        radius: 8,
        useMaxWidth: true,
      },
      sequence: {
        useMaxWidth: true,
        showSequenceNumbers: false,
        mirrorActors: false,
        width: 160,
        actorMargin: 180,
        messageMargin: 40,
      },
      er: {
        useMaxWidth: true,
        entityPadding: 16,
        minEntityWidth: 110,
      },
      class: {
        useMaxWidth: true,
        padding: 16,
      },
      gantt: {
        useMaxWidth: true,
        barHeight: 24,
        barGap: 6,
        topPadding: 44,
        leftPadding: 260,
        fontSize: 12,
        sectionFontSize: 13,
      },
    });

    let renderPass = Date.now();
    for (const [id, info] of diagramRegistry.entries()) {
      if (info.type === "svg" || info.type === "image") continue;
      const mount = document.getElementById(id);
      if (!mount) continue;
      try {
        renderPass += 1;
        const { svg } = await window.mermaid.render(`svg-${id}-${renderPass}`, info.source);
        mount.innerHTML = svg;
        centerSequenceLoopLabels(mount.querySelector("svg"));
      } catch (err) {
        mount.innerHTML = `<div class="diagram-error">Error al renderizar diagrama "${escapeHtml(info.title)}":\n${escapeHtml(err?.message || String(err))}</div>`;
      }
    }
  }

  // =========================================================================
  // MODAL LIGHTBOX DE ZOOM INTERACTIVO (REDIMENSIONADO VECTORIAL NÍTIDO)
  // =========================================================================
  function applyModalTransform() {
    const stage = document.getElementById("modal-stage");
    const readout = document.getElementById("zoom-level");
    if (modalState.svgEl) {
      const targetWidth = Math.max(120, Math.round(modalState.baseWidth * modalState.scale));
      const targetHeight = Math.max(80, Math.round(modalState.baseHeight * modalState.scale));
      if (modalState.svgEl.tagName.toLowerCase() === "svg") {
        modalState.svgEl.setAttribute("width", String(targetWidth));
        modalState.svgEl.setAttribute("height", String(targetHeight));
      }
      modalState.svgEl.style.width = `${targetWidth}px`;
      modalState.svgEl.style.height = `${targetHeight}px`;
    }
    if (stage) {
      const rx = Math.round(modalState.tx);
      const ry = Math.round(modalState.ty);
      stage.style.transform = rx === 0 && ry === 0 ? "none" : `translate(${rx}px, ${ry}px)`;
    }
    if (readout) {
      readout.textContent = `${Math.round(modalState.scale * 100)}%`;
    }
  }

  function openDiagramModal(diagramId) {
    const info = diagramRegistry.get(diagramId);
    const viewport = document.getElementById(diagramId);
    if (!info || !viewport) return;

    const modal = document.getElementById("diagram-modal");
    const titleEl = document.getElementById("modal-diagram-title");
    const stage = document.getElementById("modal-stage");
    if (!modal || !stage) return;

    if (info.type === "image") {
      const img = viewport.querySelector("img");
      if (!img) return;

      titleEl.textContent = info.title;
      stage.innerHTML = "";

      const clone = document.createElement("img");
      clone.src = img.src;
      clone.alt = info.title;
      clone.className = "modal-prototype-img";
      clone.draggable = false;
      clone.style.maxWidth = "none";
      clone.style.display = "block";

      const baseWidth = img.naturalWidth || img.getBoundingClientRect().width || 880;
      const baseHeight = img.naturalHeight || img.getBoundingClientRect().height || 500;

      stage.appendChild(clone);

      modal.classList.remove("hidden");
      modalState.open = true;
      modalState.svgEl = clone;
      modalState.baseWidth = baseWidth;
      modalState.baseHeight = baseHeight;
      modalState.tx = 0;
      modalState.ty = 0;

      const canvas = document.getElementById("modal-canvas");
      requestAnimationFrame(() => {
        if (canvas) {
          const cw = Math.max(320, canvas.clientWidth - 64);
          const ch = Math.max(240, canvas.clientHeight - 64);
          const fit = Math.min(cw / baseWidth, ch / baseHeight, 1.8);
          modalState.fitScale = Math.max(0.3, Math.min(2.5, Number(fit.toFixed(2))));
          modalState.scale = modalState.fitScale;
        } else {
          modalState.fitScale = 1;
          modalState.scale = 1;
        }
        applyModalTransform();
      });
      return;
    }

    const svg = viewport.querySelector("svg");
    if (!svg) return;

    titleEl.textContent = info.title;
    stage.innerHTML = "";

    const clone = svg.cloneNode(true);
    let baseWidth = 800;
    let baseHeight = 500;
    const viewBox = svg.getAttribute("viewBox");
    if (viewBox) {
      const parts = viewBox.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        baseWidth = parts[2];
        baseHeight = parts[3];
      }
    } else {
      const bbox = svg.getBoundingClientRect();
      if (bbox.width > 0 && bbox.height > 0) {
        baseWidth = bbox.width;
        baseHeight = bbox.height;
      }
    }

    clone.setAttribute("preserveAspectRatio", "xMidYMid meet");
    clone.setAttribute("shape-rendering", "geometricPrecision");
    clone.style.maxWidth = "none";
    clone.style.display = "block";

    stage.appendChild(clone);

    modal.classList.remove("hidden");
    modalState.open = true;
    modalState.svgEl = clone;
    modalState.baseWidth = baseWidth;
    modalState.baseHeight = baseHeight;
    modalState.tx = 0;
    modalState.ty = 0;

    // Ajustar zoom inicial al área visible preservando la relación de aspecto real del viewBox
    const canvas = document.getElementById("modal-canvas");
    requestAnimationFrame(() => {
      centerSequenceLoopLabels(clone);
      if (canvas) {
        const cw = Math.max(320, canvas.clientWidth - 64);
        const ch = Math.max(240, canvas.clientHeight - 64);
        const fit = Math.min(cw / baseWidth, ch / baseHeight, 1.5);
        modalState.fitScale = Math.max(0.3, Math.min(2.5, Number(fit.toFixed(2))));
        modalState.scale = modalState.fitScale;
      } else {
        modalState.fitScale = 1;
        modalState.scale = 1;
      }
      applyModalTransform();
    });
  }

  function closeDiagramModal() {
    const modal = document.getElementById("diagram-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modalState.open = false;
    modalState.svgEl = null;
  }

  function adjustZoom(delta) {
    modalState.scale = Math.max(0.3, Math.min(4.5, Number((modalState.scale + delta).toFixed(2))));
    applyModalTransform();
  }

  function setupDiagramModal() {
    document.addEventListener("click", (e) => {
      const target = e.target.closest("[data-expand-id]");
      if (target) {
        openDiagramModal(target.getAttribute("data-expand-id"));
        return;
      }
      if (e.target.closest("[data-close-modal='true']")) {
        closeDiagramModal();
      }
    });

    document.getElementById("modal-close")?.addEventListener("click", closeDiagramModal);
    document.getElementById("zoom-in")?.addEventListener("click", () => adjustZoom(0.2));
    document.getElementById("zoom-out")?.addEventListener("click", () => adjustZoom(-0.2));
    document.getElementById("zoom-reset")?.addEventListener("click", () => {
      modalState.scale = 1;
      modalState.tx = 0;
      modalState.ty = 0;
      applyModalTransform();
    });

    const canvas = document.getElementById("modal-canvas");
    if (canvas) {
      canvas.addEventListener(
        "wheel",
        (e) => {
          if (!modalState.open) return;
          e.preventDefault();
          adjustZoom(e.deltaY < 0 ? 0.12 : -0.12);
        },
        { passive: false },
      );

      canvas.addEventListener("mousedown", (e) => {
        if (!modalState.open) return;
        modalState.dragging = true;
        modalState.startX = e.clientX - modalState.tx;
        modalState.startY = e.clientY - modalState.ty;
        canvas.classList.add("dragging");
      });

      window.addEventListener("mousemove", (e) => {
        if (!modalState.dragging) return;
        modalState.tx = e.clientX - modalState.startX;
        modalState.ty = e.clientY - modalState.startY;
        applyModalTransform();
      });

      window.addEventListener("mouseup", () => {
        if (!modalState.dragging) return;
        modalState.dragging = false;
        canvas.classList.remove("dragging");
      });
    }
  }

  // =========================================================================
  // PESTAÑAS DE REQUISITOS Y UML + NAVEGACIÓN DIRECTA
  // =========================================================================
  function setReqFilter(filter) {
    document.querySelectorAll("[data-req-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-req-tab") === filter);
    });
    document.querySelectorAll("[data-req-panel]").forEach((panel) => {
      const group = panel.getAttribute("data-req-panel");
      panel.classList.toggle("hidden", filter !== "all" && group !== filter);
    });
  }

  function setUmlFilter(filter) {
    document.querySelectorAll("[data-uml-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-uml-filter") === filter);
    });
    document.querySelectorAll("[data-uml-panel]").forEach((panel) => {
      const group = panel.getAttribute("data-uml-panel");
      const hidden = filter !== "all" && group !== filter;
      panel.classList.toggle("hidden", hidden);
      if (!hidden) {
        panel.querySelectorAll(".diagram-viewport svg").forEach((svg) => centerSequenceLoopLabels(svg));
      }
    });
  }

  function jumpToElement(id, umlGroup) {
    // Asegurar visibilidad si estaba oculto por algún filtro
    const target = document.getElementById(id);
    if (!target) return;

    if (target.hasAttribute("data-req-panel")) {
      setReqFilter("all");
    }
    const umlCard = target.hasAttribute("data-uml-panel")
      ? target
      : target.closest("[data-uml-panel]");
    if (umlGroup || umlCard) {
      const activeUml = document.querySelector("[data-uml-filter].active")?.getAttribute("data-uml-filter");
      const panelGroup = umlGroup || umlCard?.getAttribute("data-uml-panel");
      if (activeUml && activeUml !== "all" && activeUml !== panelGroup) {
        setUmlFilter(panelGroup);
      }
    }

    const parentSection = target.closest("main > section[id]");
    if (parentSection) {
      document.querySelectorAll(".nav-section[data-section]").forEach((a) => {
        a.classList.toggle("active", a.getAttribute("data-section") === parentSection.id);
      });
    }

    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.classList.remove("jump-highlight");
    void target.offsetWidth;
    target.classList.add("jump-highlight");
  }

  function setupTabsAndNav() {
    document.querySelectorAll("[data-req-tab]").forEach((btn) => {
      btn.addEventListener("click", () => setReqFilter(btn.getAttribute("data-req-tab")));
    });

    document.querySelectorAll("[data-uml-filter]").forEach((btn) => {
      btn.addEventListener("click", () => setUmlFilter(btn.getAttribute("data-uml-filter")));
    });

    document.querySelectorAll("[data-jump]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const id = link.getAttribute("data-jump");
        const umlTab = link.getAttribute("data-uml-tab");
        jumpToElement(id, umlTab);
      });
    });

    // Scrollspy para resaltar la sección activa en la barra lateral
    const sections = Array.from(document.querySelectorAll("main > section[id]"));
    const navLinks = Array.from(document.querySelectorAll(".nav-section[data-section]"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((a) => {
              a.classList.toggle("active", a.getAttribute("data-section") === id);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  // =========================================================================
  // BUSCADOR INSTANTÁNEO (SIDEBAR + CTRL+K / "/")
  // =========================================================================
  function buildSearchIndex() {
    const items = [];
    const cards = document.querySelectorAll("main article[id], main section[id] > .hero-card");

    const sectionTitles = {
      portada: "1. Portada",
      "vision-requisitos": "2. Empresa, Visión y Requisitos",
      "modelado-uml": "3. Modelado UML y Análisis",
      "viabilidad-gestion": "4. Informe de Viabilidad, Gantt y PU",
      "glosario-diccionario": "5. Glosario y Diccionario",
      "conclusion-anexos": "6. Conclusiones, Agradecimientos y Anexos",
      "arquitectura-datos": "Anexo E · Arquitectura, Datos y Calidad",
    };

    cards.forEach((card) => {
      const section = card.closest("section[id]");
      const id = card.id || section?.id || "portada";
      const heading = card.querySelector("h1, h2, h3, h4")?.textContent?.trim() || id;
      const category = sectionTitles[section?.id] || "Documentación";
      const rawText = (card.innerText || "").replace(/\s+/g, " ").trim();

      // Agregar también el código Mermaid de cualquier diagrama dentro del bloque (para buscar entidades/campos/estados!)
      let diagramText = "";
      card.querySelectorAll("[data-diagram-card]").forEach((dc) => {
        const dId = dc.getAttribute("data-diagram-card");
        const info = diagramRegistry.get(dId);
        if (info) {
          diagramText += " " + info.title + (info.source ? " " + info.source : "");
        }
      });

      items.push({
        id,
        title: heading,
        category,
        umlGroup: card.getAttribute("data-uml-panel") || null,
        text: rawText,
        haystack: normalizeText(`${heading} ${category} ${rawText} ${diagramText}`),
      });
    });

    // Indexar también cada Contrato de Operación individual (CO1–CO12) para búsqueda instantánea directa
    document.querySelectorAll('[data-uml-panel="contratos"] h5[id]').forEach((heading) => {
      const title = heading.textContent?.trim() || heading.id;
      const parts = [title];
      let sib = heading.nextElementSibling;
      while (sib && !/^H[1-5]$/.test(sib.tagName)) {
        parts.push(sib.innerText || sib.textContent || "");
        sib = sib.nextElementSibling;
      }
      const text = parts.join(" ").replace(/\s+/g, " ").trim();
      items.push({
        id: heading.id,
        title,
        category: "3. Modelado UML · Contratos",
        umlGroup: "contratos",
        text,
        haystack: normalizeText(`${title} contratos de operacion ${text}`),
      });
    });

    // También indexar subsecciones de Empresa, Viabilidad, Glosario/Diccionario y Anexos para saltos precisos en Ctrl+K
    const richDocs = [
      { rootId: "doc-empresa", cat: "2. Empresa (v2.0)" },
      { rootId: "doc-viabilidad", cat: "4. Viabilidad y Gestión" },
      { rootId: "doc-glosario", cat: "5. Glosario y Diccionario" },
      { rootId: "doc-conclusiones", cat: "6. Conclusiones, Agradecimientos y Anexos" },
      { rootId: "doc-agradecimientos", cat: "6. Conclusiones, Agradecimientos y Anexos" },
      { rootId: "doc-anexos", cat: "6. Conclusiones, Agradecimientos y Anexos" },
    ];
    richDocs.forEach(({ rootId, cat }) => {
      const root = document.getElementById(rootId);
      if (!root) return;
      root.querySelectorAll("h2, h3").forEach((heading, idx) => {
        if (!heading.id) {
          heading.id = `${rootId}-sub-${idx + 1}`;
        }
        const title = heading.textContent?.trim() || heading.id;
        const parts = [title];
        let sib = heading.nextElementSibling;
        while (sib && !/^H[1-3]$/.test(sib.tagName)) {
          parts.push(sib.innerText || sib.textContent || "");
          sib = sib.nextElementSibling;
        }
        const text = parts.join(" ").replace(/\s+/g, " ").trim();
        items.push({
          id: heading.id,
          title,
          category: cat,
          umlGroup: null,
          text,
          haystack: normalizeText(`${title} ${cat} ${text}`),
        });
      });
    });

    searchIndex = items;
  }

  function querySearchIndex(query) {
    const q = normalizeText(query.trim());
    if (!q) return searchIndex.slice(0, 10);

    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];

    for (const item of searchIndex) {
      let matchAll = true;
      let score = 0;
      const normTitle = normalizeText(item.title);
      for (const term of terms) {
        if (!item.haystack.includes(term)) {
          matchAll = false;
          break;
        }
        if (normTitle.includes(term)) score += 10;
        score += 2;
      }
      if (matchAll) {
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map((s) => s.item);
  }

  function renderSearchResults(container, results, query, onSelect) {
    if (!results.length) {
      container.innerHTML = `<div class="search-empty">Sin coincidencias para "<strong>${escapeHtml(query)}</strong>". Probá con: <code>PENDIENTE</code>, <code>OrdenDeTrabajo</code>, <code>cobro_orden</code>, <code>ACID</code>, <code>/api/ventas</code>.</div>`;
      return;
    }

    container.innerHTML = results
      .map((item, idx) => {
        const snippet = item.text.slice(0, 140) + (item.text.length > 140 ? "…" : "");
        return (
          `<button class="search-result-item" type="button" data-res-idx="${idx}">` +
          `  <div class="search-result-title">` +
          `    <span>${escapeHtml(item.title)}</span>` +
          `    <span class="search-result-cat">${escapeHtml(item.category)}</span>` +
          `  </div>` +
          `  <div class="search-result-snippet">${escapeHtml(snippet)}</div>` +
          `</button>`
        );
      })
      .join("");

    container.querySelectorAll(".search-result-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-res-idx"));
        const chosen = results[idx];
        if (chosen) onSelect(chosen);
      });
    });
  }

  function setupSearch() {
    const sideInput = document.getElementById("sidebar-search-input");
    const sideResults = document.getElementById("sidebar-search-results");
    const modal = document.getElementById("search-modal");
    const modalInput = document.getElementById("global-search-input");
    const modalResults = document.getElementById("global-search-results");

    function openSearchModal() {
      modal.classList.remove("hidden");
      modalInput.value = "";
      renderSearchResults(modalResults, querySearchIndex(""), "", (item) => {
        closeSearchModal();
        jumpToElement(item.id, item.umlGroup);
      });
      setTimeout(() => modalInput.focus(), 20);
    }

    function closeSearchModal() {
      modal.classList.add("hidden");
    }

    document.getElementById("btn-open-search")?.addEventListener("click", openSearchModal);
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-search='true']")) closeSearchModal();
      if (sideResults && !e.target.closest(".sidebar-search")) {
        sideResults.classList.add("hidden");
      }
    });

    modalInput?.addEventListener("input", () => {
      const q = modalInput.value;
      const hits = querySearchIndex(q);
      renderSearchResults(modalResults, hits, q, (item) => {
        closeSearchModal();
        jumpToElement(item.id, item.umlGroup);
      });
    });

    modalInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = modalResults.querySelector(".search-result-item");
        if (first) first.click();
      }
    });

    sideInput?.addEventListener("input", () => {
      const q = sideInput.value.trim();
      if (!q) {
        sideResults.classList.add("hidden");
        return;
      }
      const hits = querySearchIndex(q);
      sideResults.classList.remove("hidden");
      renderSearchResults(sideResults, hits, q, (item) => {
        sideResults.classList.add("hidden");
        sideInput.value = "";
        jumpToElement(item.id, item.umlGroup);
      });
    });

    sideInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = sideResults.querySelector(".search-result-item");
        if (first) first.click();
      }
    });

    // Atajos globales: Ctrl+K, /, B, P, M, F, Alt+←/→, ESC, +, -, 0
    document.addEventListener("keydown", (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || e.target?.isContentEditable;
      const searchOpen = Boolean(modal && !modal.classList.contains("hidden"));

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearchModal();
        return;
      }

      if (e.key === "Escape") {
        if (modalState.open) closeDiagramModal();
        if (searchOpen) closeSearchModal();
        if (sideResults) sideResults.classList.add("hidden");
        if (document.body.classList.contains("projector-drawer-open")) {
          setProjectorDrawer(false);
        }
        return;
      }

      if (modalState.open) {
        if (e.key === "+" || e.key === "=") { e.preventDefault(); adjustZoom(0.2); }
        else if (e.key === "-") { e.preventDefault(); adjustZoom(-0.2); }
        else if (e.key === "0") {
          e.preventDefault();
          modalState.scale = 1;
          modalState.tx = 0;
          modalState.ty = 0;
          applyModalTransform();
        }
        return;
      }

      if (typing || searchOpen) return;

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          navigateSectionRelative(1);
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          navigateSectionRelative(-1);
          return;
        }
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const lower = e.key.toLowerCase();
      if (e.key === "/") {
        e.preventDefault();
        openSearchModal();
      } else if (lower === "p") {
        e.preventDefault();
        toggleProjectorMode();
      } else if (lower === "m" && document.body.classList.contains("projector-mode")) {
        e.preventDefault();
        toggleProjectorDrawer();
      } else if (lower === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (lower === "b") {
        if (document.body.classList.contains("projector-mode")) {
          toggleProjectorDrawer();
        } else {
          toggleSidebar();
        }
      }
    });
  }

  // =========================================================================
  // MODO PROYECTOR (AULA / CAÑÓN), DRAWER, PANTALLA COMPLETA Y NAVEGACIÓN ALT+←/→
  // =========================================================================
  function showProjectorToast(message, durationMs = 3000) {
    const toast = document.getElementById("projector-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.setAttribute("aria-hidden", "false");
    toast.classList.add("visible");
    if (projectorToastTimer) clearTimeout(projectorToastTimer);
    projectorToastTimer = setTimeout(() => {
      toast.classList.remove("visible");
      toast.setAttribute("aria-hidden", "true");
    }, durationMs);
  }

  function setProjectorDrawer(open) {
    const isProjector = document.body.classList.contains("projector-mode");
    const shouldOpen = Boolean(open && isProjector);
    document.body.classList.toggle("projector-drawer-open", shouldOpen);
    const backdrop = document.getElementById("projector-backdrop");
    const menuBtn = document.getElementById("btn-projector-menu");
    if (backdrop) {
      backdrop.classList.toggle("hidden", !shouldOpen);
      backdrop.setAttribute("aria-hidden", String(!shouldOpen));
    }
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(shouldOpen));
    }
  }

  function toggleProjectorDrawer() {
    if (!document.body.classList.contains("projector-mode")) return;
    setProjectorDrawer(!document.body.classList.contains("projector-drawer-open"));
  }

  function applyProjectorMode(active, { announce = false } = {}) {
    const enabled = Boolean(active);
    document.body.classList.toggle("projector-mode", enabled);
    setProjectorDrawer(false);

    const btn = document.getElementById("btn-projector-mode");
    if (btn) {
      btn.classList.toggle("is-active", enabled);
      btn.setAttribute("aria-pressed", String(enabled));
    }

    try {
      sessionStorage.setItem(STORAGE_KEYS.projectorSession, enabled ? "1" : "0");
    } catch {
      // sessionStorage no disponible
    }

    if (enabled && announce) {
      showProjectorToast("P: Proyector · M: Menú · F: Pantalla completa · Alt+←/→: Secciones", 3000);
    }
  }

  function toggleProjectorMode() {
    const next = !document.body.classList.contains("projector-mode");
    applyProjectorMode(next, { announce: next });
  }

  function syncFullscreenButton() {
    const isFs = Boolean(document.fullscreenElement);
    const btn = document.getElementById("btn-fullscreen");
    if (btn) {
      btn.classList.toggle("is-active", isFs);
      btn.setAttribute("aria-pressed", String(isFs));
    }
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen?.();
        if (req && typeof req.catch === "function") req.catch(() => {});
      } else {
        const ex = document.exitFullscreen?.();
        if (ex && typeof ex.catch === "function") ex.catch(() => {});
      }
    } catch {
      // Fullscreen API no soportada o bloqueada
    }
  }

  function navigateSectionRelative(delta) {
    const sections = Array.from(document.querySelectorAll("main > section[id]"));
    if (!sections.length) return;

    const activeLink = document.querySelector(".nav-section.active[data-section]");
    let idx = activeLink
      ? sections.findIndex((s) => s.id === activeLink.getAttribute("data-section"))
      : -1;

    if (idx === -1) {
      let bestDist = Infinity;
      sections.forEach((sec, i) => {
        const dist = Math.abs(sec.getBoundingClientRect().top - 90);
        if (dist < bestDist) {
          bestDist = dist;
          idx = i;
        }
      });
    }

    const nextIdx = Math.max(0, Math.min(sections.length - 1, idx + delta));
    const target = sections[nextIdx];
    if (target) {
      setProjectorDrawer(false);
      jumpToElement(target.id);
    }
  }

  function setupProjectorMode() {
    document.getElementById("btn-projector-mode")?.addEventListener("click", toggleProjectorMode);
    document.getElementById("btn-projector-menu")?.addEventListener("click", toggleProjectorDrawer);
    document.getElementById("btn-fullscreen")?.addEventListener("click", toggleFullscreen);
    document.getElementById("projector-backdrop")?.addEventListener("click", () => setProjectorDrawer(false));
    document.addEventListener("fullscreenchange", syncFullscreenButton);

    // Cerrar drawer automáticamente al elegir cualquier sección o subítem del menú lateral
    const sidebarNav = document.getElementById("sidebar-nav");
    sidebarNav?.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        setProjectorDrawer(false);
      }
    });

    // Restaurar únicamente desde sessionStorage (arranca desactivado en sesión nueva)
    let saved = false;
    try {
      saved = sessionStorage.getItem(STORAGE_KEYS.projectorSession) === "1";
    } catch {
      saved = false;
    }
    applyProjectorMode(saved, { announce: false });
    syncFullscreenButton();
  }

  // =========================================================================
  // CONTROLES DE BARRA SUPERIOR (SIDEBAR, TEMA, FUENTE, PROTOTIPO)
  // =========================================================================
  function toggleSidebar() {
    const layout = document.getElementById("app-layout");
    const btn = document.getElementById("btn-toggle-sidebar");
    if (!layout) return;
    const collapsed = layout.classList.toggle("sidebar-collapsed");
    if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
  }

  function applyTheme(theme, rerenderDiagrams) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    const moon = document.getElementById("icon-moon");
    const sun = document.getElementById("icon-sun");
    if (moon && sun) {
      moon.classList.toggle("hidden", theme === "dark");
      sun.classList.toggle("hidden", theme !== "dark");
    }
    if (rerenderDiagrams) {
      renderAllMermaid();
    }
  }

  function applyFontSize(px) {
    const clamped = Math.max(14, Math.min(22, px));
    document.documentElement.style.setProperty("--base-font-size", `${clamped}px`);
    localStorage.setItem(STORAGE_KEYS.fontSize, String(clamped));
  }

  function applyPrototypeUrl(url) {
    const clean = (url || DEFAULT_PROTOTYPE_URL).trim().replace(/\/+$/, "");
    localStorage.setItem(STORAGE_KEYS.protoUrl, clean);

    const mainBtn = document.getElementById("btn-prototype");
    if (mainBtn) mainBtn.href = clean;

    document.querySelectorAll(".proto-link[data-route]").forEach((a) => {
      const route = a.getAttribute("data-route") || "";
      a.href = `${clean}${route}`;
    });
  }

  function setupTopbarControls() {
    document.getElementById("btn-toggle-sidebar")?.addEventListener("click", toggleSidebar);

    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
    applyTheme(savedTheme, false);

    document.getElementById("btn-theme")?.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark", true);
    });

    const savedFont = Number(localStorage.getItem(STORAGE_KEYS.fontSize) || 16);
    applyFontSize(Number.isFinite(savedFont) ? savedFont : 16);

    document.getElementById("btn-font-inc")?.addEventListener("click", () => {
      const cur = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      applyFontSize(cur + 1);
    });
    document.getElementById("btn-font-dec")?.addEventListener("click", () => {
      const cur = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      applyFontSize(cur - 1);
    });

    const savedUrl = localStorage.getItem(STORAGE_KEYS.protoUrl) || DEFAULT_PROTOTYPE_URL;
    applyPrototypeUrl(savedUrl);

    document.getElementById("btn-config-proto")?.addEventListener("click", () => {
      const current = localStorage.getItem(STORAGE_KEYS.protoUrl) || DEFAULT_PROTOTYPE_URL;
      const next = window.prompt(
        "Ingresá la URL base del Prototipo en Vivo (Frontend React):",
        current,
      );
      if (next !== null && next.trim()) {
        applyPrototypeUrl(next);
      }
    });
  }

  // =========================================================================
  // EDITOR DE DATOS DE PORTADA (INTEGRANTES / COMISIÓN / DOCENTES)
  // =========================================================================
  function loadPortadaData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.portada);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.integrantes)) return parsed;
      }
    } catch {
      // Ignorar JSON corrupto
    }
    return { ...PORTADA_DEFAULTS, integrantes: [...PORTADA_DEFAULTS.integrantes] };
  }

  function renderPortadaData(data) {
    document.getElementById("meta-catedra").textContent = data.catedra;
    document.getElementById("meta-comision").textContent = data.comision;
    document.getElementById("meta-docentes").textContent = data.docentes;
    document.getElementById("meta-fecha").textContent = data.fecha;

    const list = document.getElementById("meta-integrantes");
    list.innerHTML = data.integrantes
      .map((member) => `<li>${escapeHtml(member)}</li>`)
      .join("");
  }

  function setupPortadaEditor() {
    let data = loadPortadaData();
    renderPortadaData(data);

    const form = document.getElementById("portada-editor");
    const btnEdit = document.getElementById("btn-edit-portada");
    const btnCancel = document.getElementById("btn-cancel-portada");
    const btnReset = document.getElementById("btn-reset-portada");

    function fillForm(d) {
      document.getElementById("input-catedra").value = d.catedra;
      document.getElementById("input-comision").value = d.comision;
      document.getElementById("input-docentes").value = d.docentes;
      document.getElementById("input-fecha").value = d.fecha;
      document.getElementById("input-integrantes").value = d.integrantes.join("\n");
    }

    btnEdit?.addEventListener("click", () => {
      fillForm(data);
      form.classList.toggle("hidden");
    });

    btnCancel?.addEventListener("click", () => {
      form.classList.add("hidden");
    });

    btnReset?.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.portada);
      data = { ...PORTADA_DEFAULTS, integrantes: [...PORTADA_DEFAULTS.integrantes] };
      renderPortadaData(data);
      fillForm(data);
    });

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      data = {
        catedra: document.getElementById("input-catedra").value.trim() || PORTADA_DEFAULTS.catedra,
        comision: document.getElementById("input-comision").value.trim() || PORTADA_DEFAULTS.comision,
        docentes: document.getElementById("input-docentes").value.trim() || PORTADA_DEFAULTS.docentes,
        fecha: document.getElementById("input-fecha").value.trim() || PORTADA_DEFAULTS.fecha,
        integrantes: document
          .getElementById("input-integrantes")
          .value.split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      localStorage.setItem(STORAGE_KEYS.portada, JSON.stringify(data));
      renderPortadaData(data);
      form.classList.add("hidden");
    });
  }

  // =========================================================================
  // FILTRO RÁPIDO INTERACTIVO DEL GLOSARIO (30 TÉRMINOS)
  // =========================================================================
  function setupGlossaryFilter() {
    const input = document.getElementById("glossary-filter-input");
    const countEl = document.getElementById("glossary-filter-count");
    const clearBtn = document.getElementById("glossary-filter-clear");
    const glosarioRoot = document.getElementById("doc-glosario");
    if (!input || !glosarioRoot) return;

    // Localizar la tabla del Glosario (la primera tabla cuya cabecera contiene "Término")
    const tables = Array.from(glosarioRoot.querySelectorAll("table"));
    const glossaryTable = tables.find((tbl) =>
      normalizeText(tbl.querySelector("thead")?.textContent || "").includes("termino"),
    );
    if (!glossaryTable) return;

    const rows = Array.from(glossaryTable.querySelectorAll("tbody tr"));
    const total = rows.length;

    function applyFilter() {
      const q = normalizeText(input.value.trim());
      let visible = 0;
      rows.forEach((row) => {
        const match = !q || normalizeText(row.textContent || "").includes(q);
        row.classList.toggle("hidden", !match);
        if (match) visible += 1;
      });
      if (countEl) {
        countEl.textContent = `Mostrando ${visible} de ${total} términos`;
      }
      if (clearBtn) {
        clearBtn.classList.toggle("hidden", !q);
      }
    }

    input.addEventListener("input", applyFilter);
    clearBtn?.addEventListener("click", () => {
      input.value = "";
      applyFilter();
      input.focus();
    });

    applyFilter();
  }

  // =========================================================================
  // INICIALIZACIÓN PRINCIPAL
  // =========================================================================
  async function init() {
    setupTopbarControls();
    setupProjectorMode();
    setupPortadaEditor();
    buildDocsContent();
    setupGlossaryFilter();
    setupTabsAndNav();
    setupDiagramModal();
    buildSearchIndex();
    setupSearch();
    await renderAllMermaid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
