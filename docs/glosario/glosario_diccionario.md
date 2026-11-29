# Glosario y Diccionario de Datos

**Nov@ Computación — Sistema de gestión de ventas y servicios**  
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
| 21/09/2026 | 1.5 | Versión inicial del Glosario con términos del Documento Visión. |
| 02/11/2026 | 2.0 | Se agregan términos de casos de uso y contratos al Glosario. Se completa el Diccionario de Datos. |

---

## 1. Introducción

### 1.1 Propósito
Establecer un vocabulario común, preciso y libre de ambigüedades entre los stakeholders de Nov@ Computación, analistas y desarrolladores, junto con la especificación formal de los atributos de datos del sistema.

### 1.2 Alcance
Comprende los términos del dominio y el diccionario de datos correspondientes a los módulos de **ventas**, **productos y stock**, **servicio técnico** y **reportes**. Quedan fuera de alcance los términos y estructuras específicos de **facturación electrónica** y **pagos online**.

### 1.3 Referencias
- Larman, Craig. *UML y Patrones*, 2ª edición. Pearson – Prentice Hall, 2003. Capítulo 7, sección 7.7 (Glosario).
- Documento de la Empresa (v2.0), Documento Visión (v1.5), Especificación Complementaria (v2.0) y Tercer Avance TFI de Nov@ Computación.

---

## 2. Definiciones (Glosario — 30 términos)

| # | Término | Definición | Alias |
|---:|---|---|---|
| 1 | **Alias bancario** | Identificador alfanumérico asociado a la cuenta bancaria del comercio utilizado por el cliente para efectuar pagos mediante transferencia. | Alias de transferencia |
| 2 | **Área técnica** | Sector operativo del comercio encargado de diagnosticar, presupuestar y reparar los equipos ingresados por los clientes. | Taller / Servicio Técnico |
| 3 | **Caja** | Resguardo físico de dinero en efectivo en el mostrador donde el vendedor deposita los cobros y retira el vuelto. | Caja registradora |
| 4 | **Cliente** | Persona física que compra productos en el local o ingresa uno o más equipos para su reparación en el servicio técnico. | Comprador / Titular |
| 5 | **Código de barras** | Secuencia numérica estandarizada impresa en la etiqueta del producto que permite su identificación rápida mediante un lector óptico. | Código del producto / C.B. |
| 6 | **Código postal** | Identificador numérico de ubicación geográfica requerido como dato obligatorio al registrar un cliente para servicio técnico. | CP |
| 7 | **Comandera** | Impresora térmica de mostrador utilizada para emitir los tickets físicos de venta y comprobantes de cobro. | Impresora de tickets / Impresora térmica |
| 8 | **Comprobante de venta** | Documento impreso emitido por el sistema al finalizar una venta o cobro de servicio con el detalle de ítems, importes y medio de pago. | Ticket / Ticket de venta |
| 9 | **Descuento** | Reducción porcentual aplicada sobre el subtotal de la venta según política comercial (10% por pago en efectivo a clientes, 20% a empleados). | Bonificación |
| 10 | **Diagnóstico** | Evaluación técnica realizada sobre un equipo ingresado para identificar la causa de la falla y determinar los trabajos o repuestos necesarios. | Informe técnico |
| 11 | **Duplicado de orden** | Copia impresa de la orden de trabajo que se entrega firmada al cliente como constancia de recepción de su equipo. | Copia de orden / Talón del cliente |
| 12 | **Equipo** | Dispositivo electrónico o informático (PC, notebook, periférico, etc.) entregado por un cliente al servicio técnico para su reparación. | Dispositivo / Artículo a reparar |
| 13 | **Estado de la orden** | Situación vigente en el ciclo de vida de una orden de trabajo (`PENDIENTE` / recibida, `EN_REPARACION`, `FINALIZADO`, `ENTREGADO`). | Estado OST |
| 14 | **Fecha aproximada de salida** | Fecha estimada de finalización y entrega del equipo informada al cliente al momento de registrar el ingreso. | Fecha estimada de entrega |
| 15 | **Interés de tarjeta** | Recargo porcentual vigente establecido para operaciones abonadas con tarjeta de crédito. | Recargo financiero |
| 16 | **Lector de código de barras** | Dispositivo periférico de entrada que escanea el código de barras de los productos para agilizar su carga en el punto de venta. | Escáner |
| 17 | **Legajo** | Identificador único interno asignado a cada vendedor o técnico que trabaja en Nov@ Computación. | Número de empleado |
| 18 | **Línea de venta** | Registro individual dentro de una venta que asocia un producto con la cantidad adquirida y su precio unitario al momento de la operación. | Ítem / Detalle de venta |
| 19 | **Medio de pago** | Modalidad elegida por el cliente para abonar una venta o servicio técnico (efectivo, transferencia bancaria o tarjeta de crédito/débito). | Forma de pago / Método de pago |
| 20 | **Orden de trabajo** | Registro numerado e inmutable que documenta el ingreso de uno o más equipos de un cliente, su seguimiento técnico, presupuesto y entrega. | OST / Orden de servicio técnico |
| 21 | **Pago** | Transacción financiera mediante la cual el cliente cancela el importe total de una venta o de una reparación finalizada. | Cobro |
| 22 | **Presupuesto** | Valor monetario estimado por el área técnica para ejecutar la reparación de un equipo, sujeto a aceptación previa del cliente. | Cotización |
| 23 | **Producto** | Bien comercializado en el mostrador o utilizado como insumo/repuesto en reparaciones, identificado por código, precio y stock. | Artículo / Insumo |
| 24 | **Sistema de autorización de pagos** | Sistema externo (terminal POS / entidad financiera) que valida y aprueba o rechaza los pagos con tarjeta. | Sistema de cobro / Terminal de cobro |
| 25 | **Stock** | Cantidad de unidades físicas disponibles de un producto en el inventario del comercio. | Inventario / Existencias |
| 26 | **Stock negativo** | Situación excepcional en la que la cantidad registrada en el sistema es menor a cero y requiere validación del vendedor al vender. | Desfase de stock |
| 27 | **Subtotal** | Sumatoria de los importes parciales (`precio unitario × cantidad`) de todas las líneas de una venta antes de aplicar descuentos o intereses. | Suma parcial |
| 28 | **Técnico** | Empleado del área técnica responsable de diagnosticar equipos, cargar repuestos utilizados, definir la mano de obra y completar reparaciones. | Personal técnico |
| 29 | **Vendedor** | Empleado de atención al cliente responsable de operar el punto de venta, registrar ingresos de equipos, cobrar y gestionar entregas. | Cajero / Recepcionista |
| 30 | **Venta** | Operación comercial completa mediante la cual se transfieren uno o más productos (o se factura un servicio técnico) a cambio de un pago. | Operación de venta / Compra |

---

## 3. Diccionario de Datos (9 categorías)

### 3.1 Cliente
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `nombre` | Nombre(s) de pila del cliente. | Cadena de texto (`String`) | 2 a 60 caracteres alfabéticos (obligatorio) |
| `apellido` | Apellido(s) del cliente. | Cadena de texto (`String`) | 2 a 60 caracteres alfabéticos (obligatorio) |
| `dni` | Documento Nacional de Identidad único del cliente. | Entero / Cadena numérica (`Integer`) | 7 a 8 dígitos numéricos positivos, único |
| `telefono` | Número telefónico de contacto del cliente. | Cadena numérica (`String` / `Integer`) | 7 a 15 dígitos (obligatorio) |
| `direccion` | Domicilio físico del cliente. | Cadena alfanumérica (`String`) | 4 a 120 caracteres (obligatorio) |
| `codigoPostal` | Código postal correspondiente al domicilio del cliente. | Cadena alfanumérica (`String`) | 4 a 8 caracteres (obligatorio) |
| `correo` | Dirección de correo electrónico del cliente. | Cadena con formato email (`String`) | Formato `usuario@dominio` (opcional) |

### 3.2 Equipo
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `tipo` | Categoría o tipo de equipo ingresado (notebook, PC, impresora, etc.). | Cadena de texto (`String`) | 2 a 50 caracteres (obligatorio) |
| `modelo` | Marca y modelo descriptivo del equipo. | Cadena alfanumérica (`String`) | 2 a 100 caracteres (obligatorio) |

### 3.3 Vendedor
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `legajo` | Identificador único interno del vendedor. | Cadena alfanumérica (`String`) | Formato `LEG-0001` o numérico único (obligatorio) |
| `nombre` | Nombre del vendedor. | Cadena de texto (`String`) | 2 a 60 caracteres (obligatorio) |
| `apellido` | Apellido del vendedor. | Cadena de texto (`String`) | 2 a 60 caracteres (obligatorio) |

### 3.4 Técnico
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `legajo` | Identificador único interno del técnico. | Cadena alfanumérica (`String`) | Formato `LEG-0001` o numérico único (obligatorio) |
| `nombre` | Nombre del técnico. | Cadena de texto (`String`) | 2 a 60 caracteres (obligatorio) |
| `apellido` | Apellido del técnico. | Cadena de texto (`String`) | 2 a 60 caracteres (obligatorio) |

### 3.5 Orden de trabajo
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `nroDeOrden` | Número único generado automáticamente por el sistema para identificar la OST. | Entero autoincremental (`Integer`) | Entero `>= 1`, único e inmutable |
| `fechaDeRecepcion` | Fecha en la que el equipo ingresa al local. | Fecha (`Date` / `DD/MM/AAAA`) | Fecha actual de alta (obligatorio) |
| `fechaAproximadaDeSalida` | Fecha estimada de finalización/entrega del equipo. | Fecha (`Date` / `DD/MM/AAAA`) | `>= fechaDeRecepcion` (opcional al alta) |
| `fallaReportada` | Descripción del problema informado por el cliente al ingresar el equipo. | Texto libre (`Text`) | Hasta 500 caracteres |
| `diagnostico` | Detalle técnico de la falla detectada en el taller. | Texto libre (`Text`) | Hasta 1000 caracteres (registrado en reparación) |
| `presupuesto` | Importe estimado de reparación informado al cliente. | Moneda (`Decimal(12,2)`) | `>= 0.00` |
| `estado` | Estado vigente dentro del ciclo de vida de la orden. | Enumeración (`String`) | `PENDIENTE` (recibida), `EN_REPARACION`, `FINALIZADO`, `ENTREGADO` (entregada) |

### 3.6 Producto
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `codigo` | Código interno o código de barras que identifica al producto. | Cadena alfanumérica (`String`) | 1 a 50 caracteres, único |
| `nombre` | Denominación comercial o descripción del producto. | Cadena de texto (`String`) | 2 a 120 caracteres (obligatorio) |
| `precio` | Precio unitario de venta vigente al público. | Moneda (`Decimal(12,2)`) | `> 0.00` |
| `stock` | Cantidad de unidades disponibles en inventario. | Entero (`Integer`) | Entero (habitualmente `>= 0`; controla alertas de stock bajo/negativo) |

### 3.7 Línea de venta
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `cantidad` | Número de unidades del producto incluidas en la línea. | Entero (`Integer`) | `>= 1` |
| `precioUnitario` | Precio unitario congelado del producto al momento de la venta. | Moneda (`Decimal(12,2)`) | `> 0.00` |

### 3.8 Venta
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `fecha` | Fecha calendario en la que se registra la venta. | Fecha (`Date` / `DD/MM/AAAA`) | Fecha actual del sistema |
| `hora` | Hora exacta de registro de la operación. | Hora (`Time` / `HH:MM:SS`) | `00:00:00` a `23:59:59` (TZ Argentina) |
| `/subtotal` | Atributo derivado: suma de `precioUnitario × cantidad` de todas las líneas asociadas. | Moneda (`Decimal(12,2)`) | `> 0.00` |
| `descuento` | Monto descontado sobre el subtotal (10% efectivo cliente, 20% empleado, 0% resto). | Moneda (`Decimal(12,2)`) | `>= 0.00` y `<= subtotal` |
| `/total` | Atributo derivado: importe final a abonar (`subtotal - descuento + interés`). | Moneda (`Decimal(12,2)`) | `>= 0.00` |

### 3.9 Pago
| Atributo | Descripción | Formato | Rango de Valores |
|---|---|---|---|
| `monto` | Importe abonado por el cliente para cancelar la operación. | Moneda (`Decimal(12,2)`) | `> 0.00` |
| `medioDePago` | Medio utilizado para efectuar el pago. | Enumeración (`String`) | `Efectivo`, `Transferencia`, `Tarjeta de crédito`, `Tarjeta de débito` |
