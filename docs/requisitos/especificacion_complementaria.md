# Especificación Complementaria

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
| 21/09/2026 | 1.5 | Especificación Complementaria y reglas de negocio. |
| 27/11/2026 | 2.0 | Actualización de Entrega Final: alineación de descripción textual con el diagrama del proceso de venta. |

---

## 1. Introducción

### 1.1 Propósito
El propósito de este documento es definir los requerimientos del sistema de gestión de ventas y servicios de Nov@ Computación que no se encuentran expresados en los casos de uso. Se describen los atributos de calidad (usabilidad, fiabilidad, rendimiento y soportabilidad), las restricciones de diseño e implementación, las interfaces con hardware, las reglas de negocio y las cuestiones legales aplicables.

### 1.2 Alcance
Este documento aplica a todo el sistema de Nov@ Computación, incluyendo los módulos de **ventas**, **productos y stock**, **servicio técnico** y **reportes**.

### 1.3 Referencias
- Larman, Craig. *UML y Patrones*, 2ª edición. Pearson – Prentice Hall, 2003. Capítulo 7, sección 7.2.
- Sommerville, Ian. *Ingeniería de Software*, 9ª edición. Pearson, 2011.
- Kendall, Kenneth y Kendall, Julie. *Análisis y Diseño de Sistemas*, 8ª edición. Pearson, 2011.

---

## 2. Reglas del dominio – [Reglas de negocio]

| Id | Regla | Grado de variación | Origen |
|---|---|---|---|
| **Regla 1** | Se debe entregar siempre el ticket al cliente al finalizar la venta. | Medio. El negocio podría pasar a enviar el comprobante en formato digital. | Política del negocio |
| **Regla 2** | Al dejar un equipo para reparación, se deben registrar obligatoriamente los datos del cliente (Nombre y apellido, DNI, Dirección, Número de teléfono, código postal). | Bajo. | Política del negocio |
| **Regla 3** | Las ventas abonadas con tarjeta de crédito deben contemplar el interés vigente establecido por el Gobierno. | Alto. Las entidades modifican sus intereses con frecuencia. | Política de la entidad bancaria emisora de la tarjeta |
| **Regla 4** | Las compras con tarjeta de crédito requieren la firma del cliente en el comprobante de la operación. | Medio. Podría migrar a un dispositivo de captura digital de firma. | Política de la entidad bancaria emisora de la tarjeta |
| **Regla 5** | Se aplica un descuento del 10% a los clientes que paguen en efectivo y del 20% a los empleados. | Bajo. | Política de descuentos del negocio |

---

## 3. Información en dominio de interés

![Flujo del Proceso de Venta — Sistema, Vendedor y Cliente](./diagrama_proceso_venta.svg)

### 3.1 Descripción del Proceso Venta
El proceso comienza cuando el **cliente** solicita un producto. A continuación, el **vendedor** inicia el pedido de venta y el **sistema** verifica el stock disponible del producto solicitado y calcula el total de la compra. Luego, el **vendedor** informa el monto al cliente, quien elige el método de pago.

A partir de esa elección, el **vendedor** evalúa si el pago se realiza con tarjeta:
- Si paga con tarjeta, el **sistema** calcula los intereses correspondientes y continúa hacia el registro de la operación.
- Si no paga con tarjeta, el **vendedor** realiza el cobro en efectivo y continúa hacia el registro de la operación.

Finalmente, el **sistema** registra la venta, actualiza el stock y emite el ticket; el **vendedor** entrega el ticket y el **cliente** lo recibe, concluyendo el proceso.
