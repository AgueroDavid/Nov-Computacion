# Tercer avance TFI

## Fase de inicio

### 1. DOCUMENTO DE CASOS DE USO

#### Caso de uso: Registrar venta
- **Actores:** Vendedor (Principal), Sistema de autorización de pagos (apoyo)
- **Precondiciones:**
  - El vendedor debe estar identificado y autenticado en el sistema.
  - El Producto debe estar cargado con precio y stock en el sistema.
- **Postcondiciones:**
  - El sistema registra una venta y actualiza stock.
  - Generación de comprobante de venta.

**Escenario principal de éxito:**
1. El cliente llega con los productos que quiere adquirir.
2. El vendedor inicia una nueva venta.
3. El vendedor ingresa el código del producto.
4. El sistema registra y muestra los datos de los productos (precio,Stock).
5. El vendedor repite los pasos 3 y 4 hasta que se indique.
6. El sistema presenta el total de la compra.
7. El vendedor informa al cliente el total y solicita el pago.
8. El Cliente paga y el sistema gestiona el pago.
9. El sistema registra la venta completa y actualiza el stock de los productos.
10. El sistema emite el ticket de venta y el cliente se retira.

**Extensiones:**
- **a*** En cualquier momento el sistema falla:
  1. El vendedor reinicia el sistema.
  2. El sistema reconstruye desde el estado anterior.
- **b*** En cualquier momento el cliente decide cancelar la compra:
  1. El vendedor cancela la venta.
  2. El sistema descarta los datos de la venta en curso y vuelve al estado inicial.
- **3a)** El código del producto no existe en el sistema:
  1. El sistema informa el error y rechaza el ingreso.
  2. El vendedor verifica el código e intenta de nuevo, o ingresa el producto manualmente.
- **3b)** El cliente pide varias unidades del mismo producto:
  1. El cajero ingresa la cantidad junto con el código.
  2. El sistema calcula el subtotal del ítem y continua con el paso 4.
- **3c)** El cliente le pide al empleado que se elimine un artículo de compra:
  1. El vendedor introduce el código del artículo para eliminarlo de la compra.
  2. El sistema hace la suma parcial actualizada y continua.
- **4a)** El producto figura con stock negativo:
  1. El vendedor saltea la baja de stock y continúa con la venta.
- **6a)** Pago en efectivo:
  1. El sistema aplica un descuento del 10% al monto total (o 20% si es empleado).
  2. El vendedor le informa al cliente el precio con descuento.
- **7a)** Pago en efectivo:
  1. El cliente le entrega el dinero al vendedor.
  2. El vendedor recibe el pago y abre la caja.
  3. El vendedor deposita en caja el dinero, entrega el vuelto y continua con el paso 8.
- **7b)** Pago en Transferencia:
  1. El Vendedor le proporciona el alias al comprador.
  2. El comprador realiza la transferencia a la cuenta.
  3. El vendedor corrobora la transferencia.
  4. El sistema registra el pago en transferencia y continúa al paso 8.
- **7c)** Pago a credito:
  1. El vendedor cobra con la terminal de pago.
  2. El sistema registra el pago con tarjeta y continúa al paso 8.
  - *1a)* La terminal de pago rechaza la operación: El vendedor solicita un medio de pago alternativo y vuelve al paso 7.
- **9a)** La comandera falla al imprimir el ticket:
  1. Se reinicia el dispositivo.
  2. *1a.* Si el dispositivo no responde: El vendedor reenvía el ticket.

**Requisitos especiales:**
- La venta y la baja de stock deben guardarse juntas. Si falla una, no se aplica la otra.
- Solo un vendedor identificado puede iniciar una venta (precondición).
- El sistema responde al ingreso de cada producto en menos de 2 segundos.
- Los porcentajes de descuento y el interés de tarjeta deben poder modificarse sin cambiar el sistema.

**Lista de tecnología:**
- Lector de codigo de barras
- Servidor
- PC’s de escritorio
- Terminal de cobro
- Comandera

---

#### Caso de uso: Registrar ingreso de equipo
- **Actores:** Vendedor (principal)
- **Precondiciones:**
  - El vendedor debe estar identificado y autenticado en el sistema.
  - El sistema está operativo y conectado a la base de datos.
- **Postcondiciones:**
  - Los datos del cliente quedan registrados (nombre, apellido, DNI, dirección, nro de telefono, código postal).
  - Los datos del equipo quedan registrados (equipo, modelo, fecha de entrada y fecha aproximada de salida).
  - Se genera y guarda una orden de trabajo con los datos del cliente.
  - El equipo queda pendiente de diagnóstico, derivado al área técnica.

**Escenario de éxito:**
1. El cliente llega al local y solicita un servicio técnico para su equipo.
2. El vendedor inicia una nueva orden de trabajo.
3. El vendedor solicita los datos del cliente y del equipo.
4. El vendedor ingresa los datos del cliente y del equipo al sistema.
5. El sistema verifica que los datos obligatorios estén completos y los muestra.
6. El sistema registra la fecha de recepción y vendedor a cargo.
7. El vendedor confirma la carga.
8. El sistema genera una orden y su duplicado con los datos del cliente y el equipo y se imprime la orden.
9. El vendedor solicita la firma del cliente en ambas órdenes.
10. El vendedor pega la orden original al equipo y le da la copia al cliente.
11. El cliente recibe la orden y se retira.
12. El vendedor deriva el equipo al área técnica para su diagnóstico.

**Extensiones:**
- **a*** En cualquier momento el sistema falla:
  1. El sistema reconstruye desde el estado anterior.
  2. El vendedor reinicia el sistema.
- **b*** En cualquier momento el cliente decide no dejar el equipo:
  1. El vendedor cancela operación.
  2. El sistema descarta los datos de registro y vuelve al estado inicial.
- **3a)** El cliente ya está registrado:
  1. El vendedor busca al cliente por el nombre.
  2. El sistema muestra los datos.
  3. El vendedor verifica con el cliente que los datos estén vigentes y los actualiza si cambiaron. Continúa al paso 5.
- **4a)** Faltan datos obligatorios o son inválidos:
  1. El sistema informa qué datos faltan o son incorrectos y no permiten continuar.
  2. El vendedor solicita nuevamente al cliente y los corrige. El flujo continua en el paso 4. Si el cliente no quiere dar sus datos, no se puede recibir el equipo y la orden se cancela.
- **5a)** El cliente registra más de un equipo:
  1. El vendedor registra cada equipo repitiendo los pasos 5 y 6.
  2. El flujo continua en el paso 7.
- **8a)** El sistema falla al guardar la orden en la base de datos:
  1. El sistema informa el error y no genera el numero de orden.
  2. El vendedor reintenta el registro. Si el error persiste, se registran los datos en un cuaderno hasta que el sistema vuelve a funcionar.
- **8b)** Falla la impresión de la orden:
  1. Se reenvía el registro del equipo.

**Requisitos especiales:**
- El número de orden lo genera el sistema de forma automatica, unico y no modificable.
- Los datos del cliente son obligatorios.
- Un mismo cliente no debe quedar duplicado.
- Solo un vendedor identificado puede registrar órdenes.
- Toda orden de trabajo debe quedar asociada al vendedor que realizó el registro.

**Lista de tecnologías:**
- Servidor
- PC’s de escritorio
- Impresora

---

#### Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Actores:** Vendedor (principal), Tecnico (pasivo)
- **Precondiciones:**
  - El vendedor debe estar identificado y autenticado en el sistema.
  - Existe una orden de trabajo en estado `FINALIZADO` con presupuesto aceptado por el cliente.
  - Se le avisa al cliente que el equipo ya está listo para retirar.
- **Postcondiciones:**
  - La entrega del equipo queda registrada (asociada al vendedor y fecha de entrega) sobre la orden en estado `FINALIZADO`.
  - El cobro del servicio queda registrado.
  - El sistema genera un ticket.
  - La orden queda asociada al vendedor que realizó la entrega.

**Escenario de éxito:**
1. El cliente se presenta en el local a retirar su equipo, con su orden.
2. El vendedor inicia el registro de entrega e ingresa el número de orden.
3. El sistema muestra los datos del cliente y el equipo, el diagnóstico y el presupuesto.
4. El vendedor confirma el detalle del trabajo realizado.
5. El sistema calcula el importe total a cobrar.
6. El vendedor informa el importe al cliente y consulta el medio de pago.
7. El cliente elige el medio de pago.
8. El vendedor recibe y confirma el cobro.
9. El sistema registra la entrega y el cobro asociados a la orden en estado `FINALIZADO` y genera un ticket.
10. El técnico entrega el equipo y el ticket, y el cliente se retira.

**Extensiones:**
- **a*** El cliente decide no pagar:
  1. El vendedor envía de nuevo el equipo al área técnica y se revierte la reparación.
  2. El sistema descarta los datos del cobro.
  3. El vendedor devuelve el producto en el mismo estado en el que se lo trajo.
- **b*** El cliente decide no retirar el equipo:
  1. El equipo es enviado al almacén.
- **2a)** El cliente no tiene la orden:
  1. El vendedor pide la firma y DNI del cliente, en la orden original.
  2. El vendedor busca la orden en la base de datos y continúa con el paso 3.
- **4a)** Quien retira el equipo no es el titular de la orden:
  1. El vendedor verifica que la persona tenga la orden. Si no se puede verificar, el equipo no se entrega.
- **7a)** El cliente elige pagar en efectivo:
  1. El cliente le entrega el dinero al vendedor.
  2. El vendedor recibe el pago y abre la caja.
  3. El vendedor deposita en caja el dinero, entrega el vuelto y continua con el paso 8.
- **7b)** El cliente elige pagar con Transferencia:
  1. El Vendedor le proporciona el alias al comprador.
  2. El comprador realiza la transferencia a la cuenta.
  3. El vendedor corrobora la transferencia.
  4. El sistema registra el pago en transferencia y continúa al paso 8.
- **7c)** El cliente elige pagar con crédito:
  1. El vendedor cobra con la terminal de pago.
  2. El sistema registra el pago con tarjeta y continúa al paso 8.
  - *1a)* La terminal de pago rechaza la operación: El vendedor solicita un medio de pago alternativo y vuelve al paso 6.
- **10a)** La comandera falla al imprimir el ticket:
  1. Se reinicia el dispositivo.
  2. *1a.* Si el dispositivo no responde: El vendedor reenvía el ticket.

**Requisitos especiales:**
- La entrega debe quedar asociada al empleado que la realizó.
- La entrega y el cobro se guardan juntos. Si uno falla, el otro no se registra.
- La orden conserva el historial de sus estados (recibida, diagnosticada, reparada, entregada) con fecha de cada cambio.

**Lista de tecnologías:**
- Servidor
- PC’s de escritorio
- Terminal de cobro
- Comandera

### 2. Diagrama de casos de uso

![Diagrama de Casos de Uso — Sistema de gestión de ventas y servicios](./diagrama_casos_de_uso.svg)

### 3. Prototipos no operacionales

A continuación se presentan los prototipos no operacionales de las principales pantallas del sistema, diseñados para validar visualmente los flujos de identificación de operador, punto de venta, servicio técnico, inventario, gestión de personal y tablero gerencial de **Nov@ Computación**.

#### 1. Acceso transversal (soporte de precondición operativa)

Pantalla de soporte transversal que materializa la precondición de identificar al personal activo por legajo para garantizar trazabilidad en todas las operaciones del sistema.

![Prototipo 1 — Identificación de operador](./prototipos/01_identificacion_operador.png)

*Prototipo 1 — Identificación de operador*

#### 2. Pantallas de los Casos de Uso núcleo

![Prototipo 2 — Punto de Venta (CU 1)](./prototipos/02_punto_de_venta.png)

*Prototipo 2 — Punto de Venta (CU 1)*

![Prototipo 3 — Módulo de Servicio Técnico (CU 2 y CU 3)](./prototipos/03_servicio_tecnico.png)

*Prototipo 3 — Módulo de Servicio Técnico (CU 2 y CU 3)*

#### 3. Módulos auxiliares de soporte operativo y validación

Siguiendo el Proceso Unificado, el análisis formal de este trabajo se profundiza sobre los tres Casos de Uso núcleo (venta en mostrador, recepción de servicio técnico y entrega con cobro), por concentrar la mayor complejidad y riesgo de negocio. No obstante, el prototipo funcional incorpora tres **módulos auxiliares de soporte operativo y validación** —*Gestión de Productos e Inventario*, *Gestión de Personal* y *Dashboard de Gerencia*— cuyo rol es administrar los datos maestros (catálogo y legajos activos) y permitir la verificación en tiempo real de los resultados consolidados, sin intervenir manualmente sobre la base de datos.

![Prototipo 4 — Gestión de Productos e Inventario](./prototipos/04_productos_inventario.png)

*Prototipo 4 — Gestión de Productos e Inventario*

![Prototipo 5 — Gestión de Personal](./prototipos/05_gestion_personal.png)

*Prototipo 5 — Gestión de Personal*

![Prototipo 6 — Dashboard de Gerencia](./prototipos/06_dashboard_gerencia.png)

*Prototipo 6 — Dashboard de Gerencia*

---

## Fase de elaboración

### 1. Modelo del Dominio

![Modelo del Dominio — Nov@ Computación](./diagrama_modelo_dominio.svg)

---

### 2. Diagramas de Secuencia del Sistema (DSS)

#### Escenario: Registrar Venta

![DSS — Escenario: Registrar Venta](./dss_registrar_venta.svg)

#### Escenario: Registrar Ingreso de Equipo

![DSS — Escenario: Registrar Ingreso de Equipo](./dss_ingreso_equipo.svg)

#### Escenario: Registrar Entrega del Equipo y Cobro del Servicio

![DSS — Escenario: Registrar Entrega del Equipo y Cobro del Servicio](./dss_entrega_equipo.svg)

---

### 3. Contratos de Operación

#### Caso de Uso: Registrar Venta

##### Contrato CO1: CrearNuevaVenta
- **Operación:** `CrearNuevaVenta()`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** El vendedor está identificado y autenticado.
- **Postcondiciones:**
  - Se creó una instancia de `Venta` `v` *(creación de instancias)*.
  - `v` se asoció con el `Vendedor` actual *(formación de asociaciones)*.
  - Los atributos de `v` se inicializan: `v.fecha` y `v.hora` con la fecha y hora actuales *(modificación de atributos)*.
  - `v.estado` pasó a ser `"Nueva"` *(modificación de atributos)*.

##### Contrato CO2: IntroducirArticulo
- **Operación:** `IntroducirArticulo(codigo: Integer, cantidad: Integer)`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta en estado `Nueva`.
- **Postcondiciones:**
  - Se creó una instancia de `LineaDeVenta` `ldv` *(creación de instancias)*.
  - `ldv` se asoció con la `Venta` actual *(formación de asociaciones)*.
  - `ldv.cantidad` pasó a ser `cantidad` *(modificación de atributos)*.
  - `ldv` se asoció con un `Producto`, en base a la coincidencia del código *(formación de asociaciones)*.
  - `ldv.precioUnitario` pasó a ser el precio del `Producto` *(modificación de atributos)*.

##### Contrato CO3: FinalizarVenta
- **Operación:** `finalizarVenta()`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta en estado `Nueva` con al menos una `LineaDeVenta`.
- **Postcondiciones:**
  - `v.subtotal` pasó a ser la suma de (`precioUnitario × cantidad`) de todas las `LineaDeVenta` asociadas a `v` *(modificación de atributos)*.
  - `v.descuento` pasó a ser el 10% de `v.subtotal` si `medioDePago` es efectivo, y `0` en caso contrario *(modificación de atributos)*.
  - `v.total` pasó a ser `v.subtotal` menos `v.descuento` *(modificación de atributos)*.
  - `v.estado` pasó a ser `"Registrada"` *(modificación de atributos)*.

##### Contrato CO4: RealizarPago (Venta)
- **Operación:** `RealizarPago(medioDePago: String, monto: Moneda)`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta finalizada en estado `Registrada`.
- **Postcondiciones:**
  - Se creó una instancia de `Pago` `p` *(creación de instancias)*.
  - `p.monto` pasó a ser `monto` *(modificación de atributos)*.
  - `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.
  - `p` se asoció con la `Venta` actual *(formación de asociaciones)*.
  - `Producto.stock` disminuyó en la cantidad de cada `LineaDeVenta` de la `Venta`, para el `Producto` asociado a esa línea *(modificación de atributos)*.
  - `v.estado` pasó a ser `"Pagada"` (o `"Cancelada"` si el pago es rechazado) *(modificación de atributos)*.

#### Caso de Uso: Registrar Ingreso de Equipo

##### Contrato CO5: IniciarNuevaOrden
- **Operación:** `IniciarNuevaOrden()`
- **Referencias cruzadas:** Caso de uso: Registrar ingreso de equipo
- **Precondiciones:** El vendedor está identificado y autenticado.
- **Postcondiciones:**
  - Se creó una instancia de `OrdenDeTrabajo` `o` *(creación de instancias)*.
  - `o` se asoció con el `Vendedor` actual *(formación de asociaciones)*.
  - `o.fechaRecepcion` pasó a ser la fecha actual *(modificación de atributos)*.

##### Contrato CO6: IngresarDatos
- **Operación:** `IngresarDatos(nombre: String, apellido: String, DNI: Integer, telefono: Integer, equipo: String)`
- **Referencias cruzadas:** Caso de uso: Registrar ingreso de equipo
- **Precondiciones:** Hay una orden de trabajo en curso.
- **Postcondiciones:**
  - Si no existe un `Cliente` con ese `DNI`, se creó una instancia de `Cliente` `c` con `c.nombre = nombre`, `c.apellido = apellido`, `c.DNI = DNI` y `c.telefono = telefono` *(creación de instancias y modificación de atributos)*. Si ya existe, `c` es el `Cliente` existente.
  - `c` se asoció con `o` *(formación de asociaciones)*.
  - Se creó una instancia de `Equipo` `e` con `e.modelo = equipo` *(creación de instancias y modificación de atributos)*.
  - `e` se asoció con `c` y con `o` *(formación de asociaciones)*.

##### Contrato CO7: IngresarDatosDelEquipo
- **Operación:** `ingresarDatosDelEquipo(equipo: String)`
- **Referencias cruzadas:** Caso de uso: Registrar ingreso de equipo
- **Precondiciones:** Hay una orden de trabajo en curso con un `Cliente` asociado.
- **Postcondiciones:**
  - Se creó una instancia de `Equipo` `e2` con `e2.modelo = equipo` *(creación de instancias y modificación de atributos)*.
  - `e2` se asoció con `c` y con `o` *(formación de asociaciones)*.

##### Contrato CO8: ConfirmarOrden
- **Operación:** `ConfirmarOrden()`
- **Referencias cruzadas:** Caso de uso: Registrar ingreso de equipo
- **Precondiciones:** Hay una orden de trabajo en curso con un `Cliente` y al menos un `Equipo` asociados.
- **Postcondiciones:**
  - `o.nroOrden` pasó a ser un número único generado por el sistema *(modificación de atributos)*.
  - `o.estado` pasó a ser `"PENDIENTE"` *(modificación de atributos)*.

#### Caso de Uso: Registrar Entrega de Equipo y Cobro del Servicio

##### Contrato CO9: IniciarEntrega
- **Operación:** `IniciarEntrega()`
- **Referencias cruzadas:** Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Precondiciones:** El vendedor se encuentra autenticado en el sistema y no hay una entrega en curso.
- **Postcondiciones:**
  - Se creó una instancia de `Venta` `v` *(creación de instancias)*.
  - `v` se asoció con el `Vendedor` actual *(formación de asociaciones)*.

##### Contrato CO10: IngresarNumeroDeOrden
- **Operación:** `IngresarNumeroDeOrden(numOrden: Integer)`
- **Referencias cruzadas:** Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Precondiciones:** Hay una entrega en curso y existe una `OrdenDeTrabajo` con ese `nroOrden`.
- **Postcondiciones:**
  - `v` se asoció con la `OrdenDeTrabajo` `o` cuyo `nroOrden` coincide con el ingresado *(formación de asociaciones)*.

##### Contrato CO11: ConfirmarDetalleDelTrabajo
- **Operación:** `confirmarDetalleDeTrabajo()`
- **Referencias cruzadas:** Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Precondiciones:** Hay una entrega en curso con una `OrdenDeTrabajo` identificada en estado `FINALIZADO` y con presupuesto aceptado.
- **Postcondiciones:**
  - `v.fecha` y `v.hora` pasaron a ser la fecha y hora actuales *(modificación de atributos)*.
  - `v.total` pasó a ser el presupuesto de `o` *(modificación de atributos)*.

##### Contrato CO12: RealizarPago (Entrega de Equipo)
- **Operación:** `realizarPago(medioDePago: String, monto: Moneda)`
- **Referencias cruzadas:** Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Precondiciones:** Hay una entrega en curso con el importe total ya calculado (`Venta` asociada a la `OrdenDeTrabajo` en estado `FINALIZADO`).
- **Postcondiciones:**
  - Se creó una instancia de `Pago` `p` *(creación de instancias)*.
  - `p.monto` pasó a ser `monto` *(modificación de atributos)*.
  - `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.
  - `p` se asoció con la `Venta` de la entrega *(formación de asociaciones)*.
  - Quedó registrada la entrega y el cobro asociados a la `OrdenDeTrabajo` `o` (manteniendo su estado `FINALIZADO`) *(formación de asociaciones)*.

---

### 4. Diagrama de Transición de Estados: Venta

![Diagrama de Transición de Estados — Venta](./diagrama_estados_venta.svg)

#### Diagrama de Transición de Estados: Orden de Trabajo

![Diagrama de Transición de Estados — Orden de Trabajo](./diagrama_estados_orden.svg)

---

### 5. Modelo de Análisis

El Modelo de Análisis representa la realización de los casos de uso principales mediante clases de análisis con estereotipos **BCE** (*Boundary* / Frontera, *Control* / Coordinador y *Entity* / Entidad), manteniendo la correspondencia con los actores, el Modelo del Dominio y las operaciones del sistema.

![Modelo de Análisis General](./modelo_analisis_general.svg)
