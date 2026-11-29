# Documento Visión

**Nov@ Computación**  
**Versión 1.5**

**COMISIÓN:** 2K04 · **AÑO:** 2026  
**Docentes:** Liliana Del Prado, Sandra Rodríguez  
- Gomez Ximena — 60442
- Gonzalez Axel Ayrton — 60313
- Soto Antonella — 64434
- Agüero Angel David — 46228

## Historial de Revisiones
| Fecha | Versión | Descripción |
|---|---|---|
| 28/05/2026 | 1.0 | Versión preliminar como propuesta de desarrollo. |
| 21/09/2026 | 1.5 | Documento Visión completo (alcance de Ventas y Servicio Técnico, stakeholders y visión general del producto). |

---

## 1. Introducción

### 1.1 Propósito
El Documento Visión tiene como propósito comunicar de manera concisa las grandes ideas acerca de por qué se propuso el proyecto, cuáles son los problemas detectados en la operatoria actual, quiénes son las personas involucradas, qué necesitan y cuál será la apariencia y alcance general de la solución propuesta.

### 1.2 Alcance
El sistema informático de **Nov@ Computación** comprende dos procesos principales de negocio:
1. **Venta:** abarca desde el inicio del pedido en mostrador y la carga de productos hasta que la venta queda registrada definitivamente, el ticket de venta es emitido y el stock de los artículos se encuentra actualizado.
2. **Servicio Técnico:** abarca desde el ingreso del equipo con el registro de datos del cliente y la generación de la orden de trabajo (`PENDIENTE`), pasando por el diagnóstico, el presupuesto y la reparación (`EN_REPARACION`), hasta la finalización del trabajo (`FINALIZADO`), la entrega final del equipo y el registro del cobro del servicio.

**Fuera de alcance:** quedan excluidas de esta etapa la **facturación electrónica** (ante organismo fiscal) y los **pagos online** mediante pasarelas web.

### 1.3 Referencias
Preguntas realizadas en la entrevista inicial de relevamiento:
1. ¿Cómo registran hoy una venta?
2. ¿Qué problemas le genera eso?
3. ¿Y con las reparaciones cómo trabajan?
4. ¿Cuántas personas usarían el sistema?
5. ¿Qué información le gustaría consultar?
6. ¿Tienen productos con código de barras?
7. ¿Con qué equipamiento cuentan en el mostrador?
8. ¿Necesitan que el sistema maneje stock?
9. ¿Hay algo que el sistema no debería hacer, o algo que quiera dejar para más adelante?

---

## 2. Orientación

### 2.1 Descripción del Problema / Oportunidad

| Elemento | Descripción |
|---|---|
| **El problema / oportunidad** | El registro manual de operaciones en planillas de Excel genera errores de carga, demoras en la atención al público, falta de control sobre el inventario y ausencia de emisión formal de tickets. |
| **Afecta a** | Empleados (que deben cargar datos manualmente y repetir tareas), clientes (que demoran en caja y no reciben comprobante formal) y al dueño / administración (que carece de información confiable y centralizada). |
| **Una adecuada solución sería** | Un sistema informático de registro de ventas y servicios con carga ágil de productos, cálculo automático de totales, almacenamiento seguro en base de datos e impresión automática de tickets. |
| **El impacto / beneficio sería** | Menos ambigüedad y errores humanos, ahorro significativo de tiempo en mostrador, entrega de comprobantes claros a los clientes y un registro ordenado disponible para consulta y análisis. |

---

## 3. Descripción del personal involucrado

### 3.1 Personal involucrado (No usuarios)

| Nombre | Descripción | Responsabilidades |
|---|---|---|
| **Dueño de Negocio** | Patrocinador | Aprueba los requerimientos del proyecto y administra los cambios que se realizan sobre el mismo. |
| **Analista de Sistemas** | Releva y modela requerimientos | Captura las necesidades del comercio, analiza los procesos y elabora los modelos y documentación del sistema. |
| **Desarrollador del sistema** | Encargado de la implementación | Desarrolla y programa los requerimientos definidos en la especificación del sistema. |

### 3.2 Usuarios

| Nombre | Descripción |
|---|---|
| **Vendedor** | Es el encargado de operar el sistema en mostrador para registrar ventas, gestionar ingresos/entregas de equipos y generar remitos y tickets. |
| **Técnico** | Es el encargado de intervenir los equipos recibidos y generar los remitos/registros correspondientes a los trabajos realizados en el área técnica. |

---

## 4. Visión general del producto [Sistema de ventas N.C.]

![Visión general del producto — Sistema de Ventas N.C.](./diagrama_vision_general.svg)

---

## 5. Resumen de las características del Sistema de Información

El sistema de **Nov@ Computación** se plantea como una aplicación independiente con base de datos centralizada e integración con impresora de tickets, diseñada para reemplazar las planillas manuales de Excel y unificar la operatoria diaria del local.

### 5.1 Mejora en la operación de venta
Permite iniciar rápidamente una venta, escanear productos mediante código de barras (o ingreso manual), verificar stock disponible, calcular automáticamente subtotales, descuentos e intereses según el medio de pago, registrar la operación en base de datos, descontar el inventario y emitir el ticket físico al cliente en un único flujo continuo.

### 5.2 Información de ventas en tiempo real para la toma de decisiones
Centraliza los registros históricos y diarios para que el dueño del negocio pueda consultar al instante las **ventas del día y del mes**, el ranking de los **productos más vendidos** y el detalle de los **trabajos realizados por el área técnica**, facilitando el control financiero y la planificación de reposición de stock.
