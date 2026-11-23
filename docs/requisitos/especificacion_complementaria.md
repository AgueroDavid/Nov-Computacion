# Especificación Complementaria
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
| 21/09/2026 | 1.5 | Documento vision Documento Especificación Complementaria | |

## 1 Introducción

### 1.1 Propósito
El propósito de este documento es definir los requerimientos del sistema de registro de ventas de Nov@ Computación que no se encuentran expresados en los casos de uso. Se describen los atributos de calidad del sistema, como la usabilidad, la fiabilidad, el rendimiento y la soportabilidad, además de las restricciones de diseño e implementación, las interfaces con hardware, las reglas de negocio y las cuestiones legales aplicables. Este documento complementa al Modelo de Casos de Uso y al Documento Visión, y sirve como referencia para el equipo de desarrollo durante el diseño, la implementación y las pruebas del sistema.

### 1.2 Alcance
Este documento aplica a todo el sistema de registro de ventas de Nov@ Computación, incluyendo los módulos de ventas, productos y stock, servicio técnico y reportes.

### 1.3 Referencias

Larman, Craig. *UML y Patrones*, 2ª edición. Pearson – Prentice Hall, 2003. Capítulo 7, sección 7.2.

Sommerville, Ian. *Ingeniería de Software*, 9ª edición. Pearson, 2011. Capítulo de requerimientos funcionales y no funcionales.

Kendall, Kenneth y Kendall, Julie. *Análisis y Diseño de Sistemas*, 8ª edición. Pearson, 2011.

## 2. Reglas del dominio – [Reglas de negocio]
| Id | Regla | Grado de variación | Origen |
|---|---|---|---|
| Regla 1 | Se debe entregar siempre el ticket al cliente al finalizar la venta. | Medio. El negocio podría pasar a enviar el comprobante en formato digital. | Política del negocio |
| Regla 2 | Al dejar un equipo para reparación, se deben registrar obligatoriamente los datos del cliente. (Nombre y apellido, DNI, Direccion, Numero de teléfono, codigo postal) | Bajos | Política del negocio |
| Regla 3 | Las ventas abonadas con tarjeta de crédito deben contemplar el interés vigente establecido por el Gobierno. | Alto. Cada entidad modifica sus intereses con frecuencia. | Política de la entidad bancaria emisora de la tarjeta |
| Regla 4 | Las compras con tarjeta de crédito requieren la firma del cliente en el comprobante de la operación. | Medio. En unos años podría solicitarse la firma en un aparato de captura digital. | Política de la entidad bancaria emisora de la tarjeta |
| Regla 5 | Se aplica un descuento del 10% a los clientes que paguen en efectivo y del 20% a los empleados. | Bajo | Política de descuentos del negocio |

## 3. Información en dominio de interés

```mermaid
flowchart LR
    subgraph CLIENTE
        direction LR
        C1(( ))
        C2([Solicitar producto])
        C3([Elegir método de pago])
        C4([Recibir ticket])
        C5((( )))
    end

    subgraph VENDEDOR
        direction LR
        V1([Iniciar el pedido de venta])
        V2([Informar monto])
        V3{¿Tarjeta?}
        V4([Cobro en efectivo])
        V5([Entregar ticket])
    end

    subgraph SISTEMA
        direction LR
        S1([Verificar stock])
        S2([Calcular total de compra])
        S3([Calcular intereses])
        S4([Registrar venta y Actualizar stock])
        S5([Emitir ticket])
    end

    C1 --> C2
    C2 --> V1
    V1 --> S1
    S1 --> S2
    S2 --> V2
    V2 --> C3
    C3 --> V3
    V3 -- "Sí" --> S3
    S3 --> S4
    V3 -- "No" --> V4
    V4 --> S4
    S4 --> S5
    S5 --> V5
    V5 --> C4
    C4 --> C5

    classDef default fill:#ffffff,stroke:#1e293b,stroke-width:1.5px,color:#0f172a;
```

### 3.1 Descripción del Proceso Venta
El proceso comienza cuando el cliente solicita un producto. El sistema inicia el pedido de venta y el vendedor verifica el stock del producto solicitado. Con el stock confirmado, el vendedor calcula el total de la compra. El sistema informa el monto al cliente, quien elige el método de pago.
A partir de esa elección, el sistema evalúa si el pago es con tarjeta:
- Si paga con tarjeta, el vendedor calcula los intereses que corresponden y luego registra la venta.
- Si no paga con tarjeta, el sistema cobra en efectivo y luego se registra la venta.
Una vez que el pago está resuelto, el vendedor registra la venta y emite el ticket. El sistema entrega el ticket y el cliente lo recibe, con lo cual el proceso finaliza.