# Documento de la Empresa

**Nov@ Computación**  
**Versión 2.0**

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
| 27/11/2026 | 2.0 | Actualización de Entrega Final: estructura organizacional, procesos de negocio y BPD de Servicio Técnico Integrado. |

---

## 1. Introducción

### 1.1 Historia
**Nov@ Computación** es una empresa familiar fundada en el año **2010** en la ciudad de **Monteros** (Tucumán) por dos socios **Ingenieros en Sistemas**. Desde sus inicios se consolidó como un referente local especializado en la reparación precisa de hardware y software, la puesta a punto de equipos nuevos y la venta de productos tecnológicos y electrónica para el hogar.

### 1.2 Misión
Brindar soluciones tecnológicas integrales y confiables en Monteros, combinando la formación y el rigor de la Ingeniería en Sistemas con una atención familiar cercana y personalizada hacia cada cliente.

### 1.3 Visión
Posicionarse como la empresa tecnológica líder y de mayor confianza en Monteros y toda la región, destacándose por la calidad de su servicio técnico, la transparencia operativa y la modernización continua de sus procesos.

### 1.4 Objetivos y Valores

| Dimensión | Definición |
|---|---|
| **Objetivos** | • **Estandarizar procesos técnicos:** unificar la recepción, diagnóstico, reparación y entrega de equipos mediante procedimientos trazables.<br>• **Optimizar el tiempo de respuesta:** agilizar tanto la atención en mostrador de ventas como el ciclo completo de servicio técnico. |
| **Valores** | • **Innovación Constante:** incorporar herramientas y prácticas actuales para mejorar la gestión y el servicio.<br>• **Resolución Proactiva:** anticipar necesidades, diagnosticar con precisión y dar respuestas efectivas ante cada falla o consulta. |

---

## 2. Organización

### 2.1 Límite y Alcance del Sistema de Estudio
El sistema de estudio comprende a **Nov@ Computación** subdividido en dos grandes áreas operativas:
- **Gestión de ventas:** atención en mostrador, lectura e ingreso de productos, verificación de stock, cálculo de totales (incluyendo descuentos e intereses vigentes), registro de pagos y emisión de comprobantes.
- **Gestión de servicios:** recepción de equipos para reparación, alta y control de órdenes de trabajo, diagnóstico técnico, presupuestación, ejecución de reparaciones, entrega final y cobro del servicio.

![Límite y Alcance del Sistema de Estudio — Nov@ Computación](./diagrama_limite_alcance.svg)

### 2.2 Organigrama (4 niveles · 7 integrantes totales)

| Nivel | Área / Cargo | Integrantes |
|---|---|---|
| **1° Nivel Estratégico** | Gerencia General | 7 (total empresa) |
| **2° Nivel Táctico** | Administración (2) · Atención al Cliente (5) | 7 |
| **3° Nivel Operativo** | Almacén (1), Logística (1) *(bajo Administración)* · Servicio Técnico (3), Ventas (2) *(bajo Atención al Cliente)* | 7 |
| **4° Nivel Sección** | Sin divisiones | — |

![Organigrama de Nov@ Computación — 4 niveles, 7 integrantes](./diagrama_organigrama.svg)

---

## 3. Descripción del Proceso de Negocio

### Flujo de Mostrador (Gestión de Ventas)
1. El cliente llega al mostrador con los productos que desea adquirir o solicita asesoramiento al vendedor.
2. El vendedor inicia una nueva operación de venta y escanea los artículos con el **lector de código de barras** (o los ingresa manualmente por código).
3. El sistema verifica el **stock disponible**, muestra precio y datos del producto, y acumula los ítems hasta finalizar la carga.
4. El sistema calcula el **total de la compra**, contemplando los descuentos vigentes (pago en efectivo o descuento a empleados) o intereses por tarjeta de crédito.
5. El vendedor informa el monto, gestiona el cobro (efectivo, transferencia o tarjeta mediante terminal de pago), el sistema registra la venta definitiva, actualiza el stock y emite el **comprobante / ticket de venta** para el cliente.

### Flujo de Servicio Técnico (Gestión de Servicios)
1. Cuando un cliente acerca un equipo con fallas, el vendedor carga los **datos obligatorios del cliente** (nombre, apellido, DNI, teléfono, dirección y código postal) y los **datos del equipo** (tipo, modelo, fecha de recepción y vendedor responsable).
2. El sistema genera automáticamente un **N° de orden de trabajo (OST)** único e inmutable y emite el comprobante/duplicado para firma del cliente y etiquetado del equipo.
3. El equipo se deriva al **área técnica** para diagnóstico profundo, revisión de insumos necesarios y elaboración del **presupuesto**.
4. Se informa el presupuesto al cliente para su **aceptación o rechazo**:
   - Si el cliente **rechaza**, se devuelve el equipo sin reparar y se cierra la gestión.
   - Si el cliente **acepta**, el equipo pasa a estado **`EN_REPARACION`**, el técnico realiza la intervención y optimización, y al concluir la orden pasa a **`FINALIZADO`** y se notifica que el equipo está listo para retirar.
5. En el retiro, se valida la identidad (DNI) y la orden, se cobra el importe del servicio, se cierra la OST y se entrega el equipo junto con su comprobante.

---

## 4. Modelado del Negocio con el BPD

El siguiente Diagrama de Proceso de Negocio (*Business Process Diagram*) modela el flujo completo de **Servicio Técnico Integrado** en notación BPMN (pool externo `CLIENTE / USUARIO`, pool principal `Servicio Técnico Integrado` con sus 3 carriles, artefacto `Planilla de OST`, depósito `Inventario` y flujos de mensaje punteados):

![BPD — Servicio Técnico Integrado](./diagrama_bpd.svg)
