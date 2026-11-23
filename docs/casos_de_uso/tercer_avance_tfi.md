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
  1. El sistema reconstruye desde el estado anterior.
  2. El vendedor reinicia el sistema.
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

#### Caso de Uso: Gestionar Reparación de Equipo
- **Actores:** Técnico (Principal)
- **Precondiciones:**
  - El técnico debe estar identificado y autenticado en el sistema.
  - Existe al menos una orden de trabajo en estado `PENDIENTE` (registrada previamente por el vendedor).
  - El sistema está operativo y conectado a la base de datos.
- **Postcondiciones:**
  - El estado de la orden cambia a `FINALIZADO` (cerrando su ciclo de modificación).
  - Se descuenta de forma definitiva el stock de los repuestos utilizados.
  - El sistema calcula y sella el costo total de la reparación (suma del valor de los repuestos + costo de mano de obra).

**Escenario principal de éxito:**
1. El técnico accede al módulo de Servicio Técnico y consulta la lista de órdenes de trabajo.
2. El sistema recupera y muestra las órdenes activas, resaltando aquellas en estado `PENDIENTE`.
3. El técnico selecciona la orden correspondiente al equipo que va a intervenir y acciona la opción "Iniciar Reparación".
4. El sistema actualiza el estado de la orden a `EN_REPARACION` y habilita el panel de gestión de insumos.
5. El técnico ingresa el código del repuesto a utilizar y la cantidad.
6. El sistema verifica el stock, lo descuenta de la base de datos y suma el importe al costo total temporal de la orden.
7. El técnico repite los pasos 5 y 6 por cada repuesto adicional que requiera el equipo.
8. Una vez terminada la intervención física, el técnico ingresa el monto correspondiente al costo de la mano de obra y confirma la finalización.
9. El sistema suma la mano de obra al costo total, cambia el estado de la orden a `FINALIZADO` y guarda la transacción de forma definitiva en el historial.
10. El sistema muestra un mensaje de éxito indicando que la orden fue actualizada y el equipo está listo para entregarse.

**Extensiones:**
- **a*** En cualquier momento el sistema falla (pérdida de conexión o error de servidor):
  1. El motor de base de datos ejecuta un *rollback* de la transacción en curso, revirtiendo cualquier descuento de stock o cambio de estado parcial para mantener la consistencia.
  2. El técnico recarga la página web y reinicia el proceso desde el último estado válido guardado.
- **6a)** El código del repuesto ingresado no existe o tiene stock insuficiente:
  1. El sistema rechaza la operación, muestra un mensaje de error en pantalla indicando "Producto no encontrado" o "Stock insuficiente", y no modifica el costo ni la base de datos.
  2. El técnico verifica el código tipeado o pone la reparación en pausa hasta que ingrese mercadería al local.
- **8a)** El técnico ingresa un costo de mano de obra inválido (ej. vacío, cero o negativo):
  1. El sistema valida el input en el frontend, bloquea el envío y solicita un valor numérico válido.
  2. El técnico corrige el monto y vuelve a intentar la finalización.

**Requisitos especiales:**
- **Integridad Transaccional (ACID):** El registro de repuestos y la actualización del costo deben ejecutarse como una transacción única en PostgreSQL.
- **Protección de Estados:** El backend solo debe permitir agregar repuestos si la orden se encuentra estrictamente en el estado `EN_REPARACION`.
- **Inmutabilidad final:** Una vez que la orden pasa al estado `FINALIZADO`, la entidad queda bloqueada para modificaciones.

**Lista de tecnologías:**
- PC o Notebook en el área técnica (interfaz web).
- Servidor (Backend Node.js/Express y Base de datos PostgreSQL).

---

#### Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Actores:** Vendedor (principal), Tecnico (pasivo)
- **Precondiciones:**
  - El vendedor debe estar identificado y autenticado en el sistema.
  - Existe una orden de trabajo con presupuesto aceptado por el cliente y reparación finalizada.
  - Se le avisa al cliente que el equipo ya está listo para retirar.
- **Postcondiciones:**
  - La entrega del equipo queda registrada y la orden pasa a estado “entregada”.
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
9. El sistema registra la entrega y el cobro, cambia el estado de la orden a “entregada” y genera un ticket.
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
- La orden conserva el historial de sus estados (`PENDIENTE`, `EN_REPARACION`, `FINALIZADO`, `ENTREGADO`) con fecha de cada cambio.

**Lista de tecnologías:**
- Servidor
- PC’s de escritorio
- Terminal de cobro
- Comandera

### 2. Diagrama de casos de uso

```mermaid
flowchart LR
    Vendedor((Vendedor))
    Tecnico((Técnico))
    SistemaCobro((Sistema de<br>autorización<br>de pagos))

    subgraph SG["Sistema de gestión de ventas y servicios"]
        UC1([Registrar venta])
        UC2([Registrar ingreso de equipo])
        UC3([Gestionar reparación de equipo])
        UC4([Registrar entrega de equipo y cobro del servicio])
    end

    Vendedor --- UC1
    Vendedor --- UC2
    Vendedor --- UC4
    Tecnico --- UC3
    Tecnico --- UC4
    UC1 --- SistemaCobro
    UC4 --- SistemaCobro
```

---

## Fase de elaboración

### 1. Modelo del Dominio

```mermaid
classDiagram
    class Cliente {
        nombre
        apellido
        dni
        telefono
        direccion
        codigoPostal
        correo [opcional]
    }

    class Equipo {
        modelo
        tipo
    }

    class Vendedor {
        legajo
        nombre
        apellido
    }

    class Tecnico {
        legajo
        nombre
        apellido
    }

    class OrdenDeTrabajo {
        nroDeOrden
        fechaDeRecepcion
        fechaAproximadaDeSalida
        fallaReportada
        diagnostico
        presupuesto
        estado
    }

    class Producto {
        nombre
        codigo
        precio
        stock
    }

    class LineaDeVenta {
        cantidad
        precioUnitario
    }

    class Venta {
        fecha
        hora
        /subtotal
        descuento
        /total
    }

    class Pago {
        monto
        medioDePago
    }

    Cliente "1" -- "*" Equipo : Posee
    Equipo "1" -- "*" OrdenDeTrabajo : Tiene
    Vendedor "1" -- "*" OrdenDeTrabajo : Registra o Gestiona
    Vendedor "1" -- "*" Venta : Registra
    Tecnico "1" -- "*" OrdenDeTrabajo : Diagnostica o Repara
    OrdenDeTrabajo "0..1" -- "0..1" Venta : Genera
    Producto "1" -- "*" LineaDeVenta : Describe a
    Venta "1" -- "1..*" LineaDeVenta : Contiene
    Venta "1" -- "1..*" Pago : Se abona con
```

---

### 2. Diagramas de Secuencia del Sistema (DSS)

#### Escenario: Registrar Venta

```mermaid
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: crearNuevaVenta()
    loop Más artículos
        Vendedor->>S: introducirArticulo(codigo, cantidad)
        S-->>Vendedor: descripcion, precio, stock, subtotal
    end
    Vendedor->>S: finalizarVenta()
    S-->>Vendedor: totalVenta
    Vendedor->>S: realizarPago(medioDePago, monto)
    S-->>Vendedor: ticketDeVenta
```

#### Escenario: Registrar Ingreso de Equipo

```mermaid
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: iniciarNuevaOrden()
    Vendedor->>S: ingresarDatosCliente(nombre, apellido, dni, direccion, telefono, codigoPostal)
    S-->>Vendedor: datosCliente
    loop Más equipos
        Vendedor->>S: ingresarDatosEquipo(tipo, modelo)
        S-->>Vendedor: datosEquipo
    end
    Vendedor->>S: confirmarOrden()
    S-->>Vendedor: ordenDeTrabajo y duplicado
```

#### Escenario: Gestionar Reparación de Equipo

```mermaid
sequenceDiagram
    actor Tecnico as Técnico
    participant S as :Sistema

    Tecnico->>S: consultarOrdenesDeTrabajo()
    S-->>Tecnico: listaOrdenesActivas
    Tecnico->>S: iniciarReparacion(nroOrden)
    S-->>Tecnico: ordenEnReparacion y panelInsumos
    loop Más repuestos
        Tecnico->>S: agregarRepuesto(codigoProducto, cantidad)
        S-->>Tecnico: stockActualizado y costoParcial
    end
    Tecnico->>S: finalizarReparacion(costoManoDeObra)
    S-->>Tecnico: confirmacionFinalizacion y costoTotal
```

#### Escenario: Registrar Entrega del Equipo y Cobro del Servicio

```mermaid
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: iniciarEntrega()
    Vendedor->>S: ingresarNumeroDeOrden(nroOrden)
    S-->>Vendedor: datosOrden(cliente, equipo, diagnostico, presupuesto)
    Vendedor->>S: confirmarDetalleDeTrabajo()
    S-->>Vendedor: importeTotal
    Vendedor->>S: realizarPago(medioDePago, monto)
    S-->>Vendedor: confirmacionEntrega y ticket
```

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
  - Los atributos de `v` se inicializaron: `v.fecha` y `v.hora` con la fecha y hora actuales *(modificación de atributos)*.
  - `v.estado` pasó a ser `"en curso"` *(modificación de atributos)*.

##### Contrato CO2: IntroducirArticulo
- **Operación:** `IntroducirArticulo(codigo: Integer, cantidad: Integer)`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta en curso.
- **Postcondiciones:**
  - Se creó una instancia de `LineaDeVenta` `ldv` *(creación de instancias)*.
  - `ldv` se asoció con la `Venta` actual *(formación de asociaciones)*.
  - `ldv.cantidad` pasó a ser `cantidad` *(modificación de atributos)*.
  - `ldv` se asoció con un `Producto`, en base a la coincidencia del código *(formación de asociaciones)*.
  - `ldv.precioUnitario` pasó a ser el precio del `Producto` *(modificación de atributos)*.

##### Contrato CO3: FinalizarVenta
- **Operación:** `finalizarVenta()`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta en curso con al menos una `LineaDeVenta`.
- **Postcondiciones:**
  - `v.subtotal` pasó a ser la suma de (`precioUnitario × cantidad`) de todas las `LineaDeVenta` asociadas a `v` *(modificación de atributos)*.
  - `v.descuento` pasó a ser el 10% de `v.subtotal` si `medioDePago` es efectivo, y `0` en caso contrario *(modificación de atributos)*.
  - `v.total` pasó a ser `v.subtotal` menos `v.descuento` *(modificación de atributos)*.
  - `v.estado` pasó a ser `"en espera de pago"` *(modificación de atributos)*.

##### Contrato CO4: RealizarPago (Venta)
- **Operación:** `RealizarPago(medioDePago: String, monto: Moneda)`
- **Referencias cruzadas:** Caso de uso: Registrar Venta
- **Precondiciones:** Hay una venta finalizada, en espera de pago.
- **Postcondiciones:**
  - Se creó una instancia de `Pago` `p` *(creación de instancias)*.
  - `p.monto` pasó a ser `monto` *(modificación de atributos)*.
  - `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.
  - `p` se asoció con la `Venta` actual *(formación de asociaciones)*.
  - `Producto.stock` disminuyó en la cantidad de cada `LineaDeVenta` de la `Venta`, para el `Producto` asociado a esa línea *(modificación de atributos)*.
  - La `Venta` quedó registrada como completa *(modificación de atributos)*.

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
  - `o.estado` pasó a ser `"recibida"` *(modificación de atributos)*.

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
- **Precondiciones:** Hay una entrega en curso con una `OrdenDeTrabajo` identificada, con reparación finalizada y presupuesto aceptado.
- **Postcondiciones:**
  - `v.fecha` y `v.hora` pasaron a ser la fecha y hora actuales *(modificación de atributos)*.
  - `v.total` pasó a ser el presupuesto de `o` *(modificación de atributos)*.

##### Contrato CO12: RealizarPago (Entrega de Equipo)
- **Operación:** `realizarPago(medioDePago: String, monto: Moneda)`
- **Referencias cruzadas:** Caso de uso: Registrar entrega de equipo y cobro del servicio
- **Precondiciones:** Hay una entrega en curso con el importe total ya calculado (`Venta` asociada a la `OrdenDeTrabajo`).
- **Postcondiciones:**
  - Se creó una instancia de `Pago` `p` *(creación de instancias)*.
  - `p.monto` pasó a ser `monto` *(modificación de atributos)*.
  - `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.
  - `p` se asoció con la `Venta` de la entrega *(formación de asociaciones)*.
  - `orden.estado` pasó a ser `"entregada"` *(modificación de atributos)*.

---

### 4. Diagrama de Transición de Estados: Venta

```mermaid
stateDiagram-v2
    direction LR

    state "Escanear" as Escanear
    state "Espera de pago" as EsperaPago
    state "Cancelado" as Cancelado
    state "Aprobado" as Aprobado

    [*] --> Escanear : Nueva venta
    Escanear --> Escanear : ingresar producto
    Escanear --> EsperaPago : finalizar venta / calcular total
    EsperaPago --> Cancelado : Pago rechazado
    EsperaPago --> Aprobado : Pago aprobado / emitir ticket
    Cancelado --> [*]
    Aprobado --> [*]
```