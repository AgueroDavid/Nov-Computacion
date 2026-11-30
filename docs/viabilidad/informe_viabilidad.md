# Informe de Viabilidad y Gestión del Proyecto

**Nov@ Computación — Sistema de gestión de ventas y servicios**  
**Versión 2.5 (Entrega Final)**

**COMISIÓN:** 2K04 · **AÑO:** 2026  
**Docentes:** Liliana Del Prado, Sandra Rodríguez  
- Gomez Ximena — 60442
- Gonzalez Axel Ayrton — 60313
- Soto Antonella — 64434
- Agüero Angel David — 46228

---

## 1. Viabilidad Técnica

El relevamiento de la infraestructura disponible en Nov@ Computación confirma que el comercio cuenta con equipamiento informático base en mostrador y conectividad estable, por lo que la incorporación del nuevo sistema es técnicamente viable con inversiones acotadas de periféricos y almacenamiento.

### 1.1 Recursos de Hardware

<div class="tabla-recursos-catedra">
<table>
  <thead>
    <tr>
      <th>Especificación de los recursos Hardware</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Tecnologías de Entrada de datos<ul><li>Terminal de pagos</li></ul></td>
    </tr>
    <tr>
      <td>Tecnologías de Salida<ul><li>Impresora</li></ul></td>
    </tr>
    <tr>
      <td>Tecnologías de Procesamiento<ul><li>Computadoras</li></ul></td>
    </tr>
    <tr>
      <td>Tecnologías de Almacenamiento<ul><li>Computadoras</li></ul></td>
    </tr>
    <tr>
      <td>Tecnologías de Comunicaciones<ul><li>Teléfono</li><li>Conexión a internet</li></ul></td>
    </tr>
  </tbody>
</table>
</div>

### 1.2 Recursos de Software

<div class="tabla-recursos-catedra">
<table>
  <thead>
    <tr>
      <th>Especificación de los recursos de Software</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Sistema operativo<ul><li>Windows</li></ul></td>
    </tr>
    <tr>
      <td>Lenguaje de programación<div class="recurso-guion">-</div></td>
    </tr>
    <tr>
      <td>Antivirus<ul><li>Windows Defender</li></ul></td>
    </tr>
    <tr>
      <td>Base de Datos<ul><li>Excel</li></ul></td>
    </tr>
  </tbody>
</table>
</div>

---

## 2. Viabilidad Económica

El presupuesto estimado para la puesta en marcha integral del sistema asciende a un **Total general de `$ 1.610.000`** (ARS), discriminado en hardware, software y recursos humanos.

### 2.1 Costos de Hardware — Subtotal: `$ 1.060.000`

| Ítem | Cantidad | Proveedor | Garantía | Subtotal |
|---|---:|---|---|---:|
| Lector de código de barras | 3 | Mercado Libre | 30 días | `$ 120.000` |
| Impresora fiscal / térmica Hasar | 3 | Air.intra | Garantía Hasar | `$ 690.000` |
| Disco rígido 1 TB | 1 | Elit.SA | 3 meses | `$ 250.000` |
| **Subtotal Hardware** | | | | **`$ 1.060.000`** |

### 2.2 Costos de Software — Subtotal: `$ 150.000`

| Ítem | Vigencia / Licencia | Subtotal |
|---|---|---:|
| Dominio Web | 12 meses | `$ 150.000` |
| Antivirus (Windows Defender) | Indefinido | `$ 0` |
| Motor de Base de Datos (PostgreSQL) | Indefinido (Open Source) | `$ 0` |
| Base de Datos en la nube (plan inicial / local) | Indefinido | `$ 0` |
| Lenguaje y entorno de desarrollo (Node.js / TypeScript / React) | Indefinido (Open Source) | `$ 0` |
| **Subtotal Software** | | **`$ 150.000`** |

### 2.3 Costos de Personal — Subtotal: `$ 400.000`

| Rol | Cantidad / Duración | Subtotal |
|---|---|---:|
| Programador | 1 programador × 2 meses | `$ 400.000` |
| Usuarios finales (personal actual del local) | Sin costo adicional | `$ 0` |
| **Subtotal Personal** | | **`$ 400.000`** |

### 2.4 Resumen Económico

| Rubro | Subtotal | Participación |
|---|---:|---:|
| Hardware | `$ 1.060.000` | 65,8% |
| Software | `$ 150.000` | 9,3% |
| Personal | `$ 400.000` | 24,8% |
| **Total general** | **`$ 1.610.000`** | **100%** |

---

## 3. Viabilidad Operacional

La adopción del sistema resulta altamente favorable desde el punto de vista operativo:

- **Reemplazo progresivo de Excel:** elimina planillas dispersas, carga duplicada y cuadernos en mostrador, reduciendo errores de cálculo y desfasajes de stock.
- **Cuatro mejoras clave valoradas por los empleados:**
  1. Agilidad en la atención al cliente gracias al escaneo por código de barras y el cálculo automático de totales.
  2. Emisión inmediata de tickets y duplicados de órdenes de trabajo sin redacción manual.
  3. Trazabilidad clara del estado de cada equipo en reparación desde su ingreso hasta la entrega.
  4. Consulta rápida de stock y precios actualizados sin interrumpir la atención.
- **Perfiles con visibilidad controlada:** la separación de roles (Gerencia, Vendedor y Técnico) garantiza que cada perfil acceda únicamente a las funciones pertinentes a su tarea, sin exponer costos internos ni márgenes comerciales a perfiles operativos.
- **Capacitación acotada:** por tratarse de una interfaz web intuitiva alineada al flujo real del local, se prevé una capacitación práctica de **1 a 2 jornadas**.
- **Transición controlada y migración de datos:** se contempla un período breve de operación en paralelo junto a las planillas existentes y la migración ordenada del catálogo inicial de productos, precios y clientes frecuentes para minimizar cualquier riesgo de interrupción operativa.

---

## 4. Gestión del Proyecto

### 4.1 Estudio de Riesgos

| Tipo de Riesgo | Descripción de los Riesgos Identificados |
|---|---|
| **Tecnológico** | Caídas de conectividad o energía eléctrica en el local; fallas en periféricos (lectores de código de barras o impresoras térmicas Hasar); pérdida de datos por ausencia de copias de seguridad periódicas; incompatibilidades entre versiones de drivers o navegadores. |
| **Personal** | Disponibilidad acotada del equipo de desarrollo por cursado académico; curva de aprendizaje inicial de los vendedores y técnicos; dependencia de una sola persona para soporte técnico durante la puesta en marcha. |
| **Organizacional** | Resistencia inicial al cambio al abandonar Excel y los cuadernos; sobrecarga operativa durante el período de transición en paralelo; cambios en prioridades comerciales o horarios del local que demoren validaciones. |
| **Requerimientos** | Modificaciones frecuentes en porcentajes de descuento o tasas de interés bancarias; aparición tardía de excepciones en el flujo de servicio técnico (ej. equipos abandonados o rechazos de presupuesto); ambigüedades en datos obligatorios del cliente. |
| **Herramientas** | Cambios o limitaciones en herramientas de modelado y documentación; errores de configuración del entorno de base de datos o control de versiones que retrasen entregas parciales. |

### 4.2 Calendario del proyecto – Diagrama de Gantt (Estimación vs. Duración Real)

#### Estimación Inicial (`13/04/2026` al `11/09/2026`)

![Diagrama de Gantt — Estimación (13/04/2026 al 11/09/2026)](./gantt_estimacion.svg)

#### Duración Real (`13/04/2026` al `27/11/2026`)

![Diagrama de Gantt — Duración Real (13/04/2026 al 27/11/2026)](./gantt_real.svg)

---

## 5 Marco de desarrollo

Para el modelo de proceso unificado, el marco de desarrollo es el siguiente:

<p class="marco-referencias"><u>Referencias:</u> <strong>c</strong>= comenzar &nbsp;&nbsp; <strong>r</strong>= refinar</p>

<div class="tabla-marco-desarrollo">
<table>
  <thead>
    <tr>
      <th>Disciplinas</th>
      <th>Artefactos / Fases<br>↓</th>
      <th class="col-fase">Inicio<br>→</th>
      <th class="col-fase">Elaboración</th>
      <th class="col-fase">Construcción</th>
      <th class="col-fase">Transición</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Modelado del negocio</td>
      <td>Modelo del dominio</td>
      <td class="col-fase"></td>
      <td class="col-fase">c</td>
      <td class="col-fase"></td>
      <td class="col-fase"></td>
    </tr>
    <tr>
      <td rowspan="4">Requisitos</td>
      <td class="subrow-top">Modelo de caso de usos</td>
      <td class="col-fase subrow-top">c</td>
      <td class="col-fase subrow-top">r</td>
      <td class="col-fase subrow-top"></td>
      <td class="col-fase subrow-top"></td>
    </tr>
    <tr>
      <td class="subrow-mid">Visión</td>
      <td class="col-fase subrow-mid">c</td>
      <td class="col-fase subrow-mid">r</td>
      <td class="col-fase subrow-mid"></td>
      <td class="col-fase subrow-mid"></td>
    </tr>
    <tr>
      <td class="subrow-mid">Especificación complementaria</td>
      <td class="col-fase subrow-mid">c</td>
      <td class="col-fase subrow-mid">r</td>
      <td class="col-fase subrow-mid"></td>
      <td class="col-fase subrow-mid"></td>
    </tr>
    <tr>
      <td class="subrow-bot">Glosario</td>
      <td class="col-fase subrow-bot">c</td>
      <td class="col-fase subrow-bot">r</td>
      <td class="col-fase subrow-bot"></td>
      <td class="col-fase subrow-bot"></td>
    </tr>
    <tr>
      <td>Análisis y diseño</td>
      <td>Modelo del análisis</td>
      <td class="col-fase"></td>
      <td class="col-fase">c</td>
      <td class="col-fase"></td>
      <td class="col-fase"></td>
    </tr>
    <tr>
      <td>Implementación</td>
      <td>Modelo de implementación</td>
      <td class="col-fase"></td>
      <td class="col-fase">c</td>
      <td class="col-fase">r</td>
      <td class="col-fase">r</td>
    </tr>
    <tr>
      <td rowspan="2">Gestión de proyecto</td>
      <td class="subrow-top">Plan de desarrollo</td>
      <td class="col-fase subrow-top">c</td>
      <td class="col-fase subrow-top">r</td>
      <td class="col-fase subrow-top">r</td>
      <td class="col-fase subrow-top">r</td>
    </tr>
    <tr>
      <td class="subrow-bot">Informe de viabilidad</td>
      <td class="col-fase subrow-bot">c</td>
      <td class="col-fase subrow-bot"></td>
      <td class="col-fase subrow-bot"></td>
      <td class="col-fase subrow-bot"></td>
    </tr>
    <tr>
      <td>Pruebas</td>
      <td>Modelo de Prueba</td>
      <td class="col-fase"></td>
      <td class="col-fase">c</td>
      <td class="col-fase">r</td>
      <td class="col-fase"></td>
    </tr>
    <tr>
      <td>Entorno</td>
      <td>Marco de Desarrollo</td>
      <td class="col-fase">c</td>
      <td class="col-fase">r</td>
      <td class="col-fase"></td>
      <td class="col-fase"></td>
    </tr>
  </tbody>
</table>
</div>
