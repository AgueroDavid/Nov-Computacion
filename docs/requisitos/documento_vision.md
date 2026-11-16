# Documento Visión
**Nov@ Computación**
**Versión 1.5**

**COMISIÓN:** 2K04
- Gomez Ximena - 60442
- Gonzalez Axel Ayrton - 60313
- Soto Antonella - 64434
- Agüero Angel David - 46228

## Historial de Revisiones
| Fecha | Versión | Descripción | Autor |
|---|---|---|---|
| 28/05/2026 | 1.0 | Versión preliminar como propuesta de desarrollo. | |
| 21/09/2026 | 1.5 | Documento vision y Especificación Complementaria. | |
| 15/11/2026 | 2.0 | Actualización SDD: Inclusión del módulo de Servicio Técnico y arquitectura unificada. | Equipo de Desarrollo |

## 1. Introducción
### 1.1 Propósito
El documento Visión tiene como propósitos comunicar de manera concisa las grandes ideas acerca de por qué se propuso el proyecto, cuáles son los problemas, quiénes son las personas involucradas, qué necesitan, y cuál podría ser la apariencia de la solución propuesta.

### 1.2 Alcance
El alcance del sistema integral de Nov@ Computación comprende dos grandes flujos de negocio:
1. **Módulo de Ventas:** Desde que el vendedor inicia el pedido de venta hasta que queda realizada, con su ticket emitido y el stock actualizado.
2. **Módulo de Servicio Técnico:** La gestión integral del ciclo de vida de una reparación, desde la recepción del equipo del cliente, la asignación de repuestos y mano de obra por parte del técnico, hasta la entrega final y cobro.

*Quedan fuera de este alcance la facturación electrónica ante AFIP y las pasarelas de pagos online.*

### 1.3 Referencias
Entrevista - Preguntas realizadas:
- ¿Cómo registran hoy una venta?
- ¿Qué problemas le genera eso?
- ¿Y con las reparaciones cómo trabajan?
- ¿Cuántas personas usarían el sistema?
- ¿Qué información le gustaría consultar?
- ¿Tienen productos con código de barras?
- ¿Con qué equipamiento cuentan en el mostrador?
- ¿Necesitan que el sistema maneje stock?
- ¿Hay algo que el sistema no debería hacer, o algo que quiera dejar para más adelante?

## 2. Orientación
### 2.1 Descripción del Problema / Oportunidad
| | |
|---|---|
| **El problema / oportunidad** | El proceso de registrar ventas y reparaciones se hace de forma manual (planillas de Excel y cuadernos), lo que genera errores, demoras, inconsistencias en el inventario y pérdida del historial de los equipos. Además, no es posible emitir comprobantes profesionales. |
| **Afecta a** | Empleados (que deben cargar los datos a mano y repetir tareas), clientes (que no reciben comprobante de su compra o reparación) y al dueño/administración (que no tiene información confiable ni en tiempo real). |
| **Una adecuada solución sería** | Un sistema informático unificado que permita registrar ventas, gestionar de forma estricta los estados de las reparaciones, calcular totales automáticamente, controlar el stock y emitir tickets físicos por cada operación. |
| **El impacto / beneficio sería** | Trazabilidad total de los equipos en reparación, menos errores de carga, inventario preciso, comprobantes claros para los clientes, y un dashboard gerencial para la toma de decisiones. |

## 3. Descripción del personal involucrado [Stakeholders]
### 3.1 Resumen del personal involucrado (No usuarios)
| Nombre | Descripción | Responsabilidades |
|---|---|---|
| Dueño de Negocio | Patrocinador | Aprueba los Requerimientos y administra los cambios que se realizan en el mismo. |
| Analista de Sistemas | Revela y modela Requerimientos | Captura las necesidades y elabora el sistema. |
| Desarrollador del sistema | Encargado del desarrollo | Desarrolla y programa los requerimientos bajo Clean Architecture. |

### 3.2 Resumen de Usuarios
| Nombre | Descripción |
|---|---|
| Vendedor | Es el encargado de utilizar el sistema para registrar ventas, ingresar equipos al servicio técnico y realizar los cobros y entregas. |
| Técnico | Es el encargado de diagnosticar equipos, inyectar repuestos al sistema (afectando stock) y registrar la mano de obra de los trabajos finalizados. |

## 4. Visión general del producto
A continuación, se presenta la arquitectura a alto nivel del Sistema Unificado, modelada en código estructurado para su auditoría lógica:

```mermaid
flowchart LR
    subgraph Módulo de Ventas
        V[Vendedor] --> Pedido[Pedido de Venta]
        Pedido --> POS[Gestión en Punto de Venta]
    end
    
    subgraph Módulo Servicio Técnico
        V2[Vendedor] --> Ingreso[Recepción de Equipo]
        Ingreso --> ST[Técnico: Gestión de Reparación]
    end
    
    POS --> Cobro[Gestión de Pago e Intereses]
    ST --> Cobro
    
    Cobro --> Ticket[Emisión de Ticket / Duplicado]
    
    POS -.-> DB[(Base de Datos PostgreSQL)]
    ST -.-> DB
    Cobro -.-> DB
```

## 5. Resumen de las características del Sistema de Información
El sistema de gestión unificada de Nov@ Computación será una aplicación web moderna que reemplazará el registro manual. Toda la información se almacenará en una base de datos centralizada (PostgreSQL) garantizando transacciones seguras.

**Mejora en la operación de venta (Punto de Venta):**
Integra en una única operación todo el proceso de venta: al escanear o registrar los productos, el sistema aplica descuentos dinámicos (ej. 10% efectivo, 20% empleados), calcula intereses para tarjetas, actualiza el stock bajo transacciones ACID y emite el ticket.

**Trazabilidad del Servicio Técnico:**
El sistema digitaliza el taller de reparaciones imponiendo un ciclo de vida estricto a las órdenes (`PENDIENTE` -> `EN REPARACIÓN` -> `FINALIZADO` -> `ENTREGADO`). Garantiza que los repuestos solo se descuenten del inventario cuando un equipo está siendo intervenido y mantiene un historial exacto con fechas y responsables de cada cambio.

**Información gerencial en tiempo real:**
El sistema brinda al dueño del negocio un Dashboard interactivo actualizado en tiempo real. Permite consultar al instante las ventas del día, el ranking de los productos más vendidos y los trabajos concluidos por el área técnica, facilitando el control financiero y las decisiones sobre compras.

## Anexos
- https://www.ibm.com/docs/es/engineering-lifecycle-management-suite/doors-next/7.1.0?topic=requirements-vision-document