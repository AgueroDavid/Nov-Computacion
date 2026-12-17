# SPEC_IA_MERMAID — Especificación Semántica Consolidada (Nov@ Computación)

> **Nota para agentes IA (OpenCode / LLMs de código):** Este documento es una **especificación semántica de lectura rápida** en Markdown + Mermaid puro, pensada exclusivamente como contexto técnico para asistentes de desarrollo. Los documentos académicos oficiales del TFI (`AS-TFI-ENTREGA FINAL 1.0`, v2.5) y sus diagramas vectoriales `.svg` viven en el resto de `docs/` y en `presentacion/`.

---

## 1. Alcance y Actores del Sistema

- **Empresa / Sistema:** Nov@ Computación (Monteros, Tucumán) — *Sistema de gestión de ventas y servicios*.
- **Módulo Core 1 — Ventas de Mostrador (POS):** inicio de venta, lectura de productos por código de barras/manual, control de stock, cálculo automático de subtotal, descuentos (efectivo/empleados) e intereses (tarjeta de crédito), cobro, baja atómica de stock y emisión de ticket.
- **Módulo Core 2 — Servicio Técnico (OST):** recepción de equipos con datos obligatorios del cliente y generación automática de N° de orden + duplicado, derivación a diagnóstico, presupuestación, reparación con insumos, entrega final y cobro del servicio.
- **Actores principales:** `Vendedor` (mostrador: ventas, ingreso de equipos, cobros y entregas) y `Técnico` (taller: diagnóstico, carga de repuestos/mano de obra y reparación).
- **Sistema externo (actor de apoyo):** `Sistema de cobro` / `Sistema de autorización de pagos` (terminal POS / entidad financiera para pagos con tarjeta).
- **Fuera de alcance:** facturación electrónica ante organismo fiscal (AFIP/ARCA) y pasarelas de pagos online.

---

## 2. Reglas de Negocio

1. **Regla 1:** Se debe entregar siempre el ticket al cliente al finalizar la venta. *(Grado de variación: Medio — podría pasar a formato digital · Origen: Política del negocio).*
2. **Regla 2:** Al dejar un equipo para reparación, se deben registrar obligatoriamente los datos del cliente (`Nombre y apellido`, `DNI`, `Dirección`, `Número de teléfono`, `código postal`). *(Grado de variación: Bajo · Origen: Política del negocio).*
3. **Regla 3:** Las ventas abonadas con tarjeta de crédito deben contemplar el interés vigente establecido por el Gobierno. *(Grado de variación: Alto — las entidades modifican intereses con frecuencia · Origen: Política de la entidad bancaria emisora de la tarjeta).*
4. **Regla 4:** Las compras con tarjeta de crédito requieren la firma del cliente en el comprobante de la operación. *(Grado de variación: Medio — podría migrar a captura digital · Origen: Política de la entidad bancaria emisora de la tarjeta).*
5. **Regla 5:** Se aplica un descuento del **10%** a los clientes que paguen en efectivo y del **20%** a los empleados. *(Grado de variación: Bajo · Origen: Política de descuentos del negocio).*

---

## 3. Diagrama de Casos de Uso

*(Fiel a `docs/casos_de_uso/diagrama_casos_de_uso.svg`)*

```mermaid
flowchart LR
    Vendedor(["Vendedor"])
    SistemaCobro["«actor»<br/>Sistema de cobro"]

    subgraph SG["Sistema de gestión de ventas y servicios"]
        UC1(["Registrar venta"])
        UC2(["Registrar ingreso de equipo"])
        UC3(["Registrar entrega de equipo y cobro del servicio"])
    end

    Vendedor --- UC1
    Vendedor --- UC2
    Vendedor --- UC3
    UC1 --- SistemaCobro
    UC3 --- SistemaCobro
```

---

## 4. Modelo del Dominio

*(Fiel a `docs/casos_de_uso/diagrama_modelo_dominio.svg` — 10 clases conceptuales y 12 asociaciones con multiplicidades)*

```mermaid
classDiagram
    class NovaComputacion["Nov@ Computación"] {
        direccion
        telefono
        cuit
    }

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
        estado
    }

    class Pago {
        monto
        medioDePago
    }

    NovaComputacion "1" -- "1..*" Vendedor : Emplea
    NovaComputacion "1" -- "1..*" Tecnico : Emplea
    NovaComputacion "1" -- "*" Producto : Ofrece
    Cliente "1" -- "*" Equipo : Posee
    Equipo "1" -- "*" OrdenDeTrabajo : Tiene
    Vendedor "1" -- "*" OrdenDeTrabajo : Registra o Gestiona
    Vendedor "1" -- "*" Venta : Registra
    Tecnico "1" -- "*" OrdenDeTrabajo : Diagnostica o Repara
    OrdenDeTrabajo "0..1" -- "0..1" Venta : Genera
    Venta "1" -- "1..*" Pago : Se abona con
    Venta "1" -- "1..*" LineaDeVenta : Contiene
    Producto "1" -- "*" LineaDeVenta : Describe a
```

---

## 5. Diagramas de Secuencia del Sistema (DSS)

### 5.1 Escenario: Registrar Venta
*(Fiel a `docs/casos_de_uso/dss_registrar_venta.svg`)*

```mermaid
%%{init: {'sequence': {'mirrorActors': false}}}%%
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: crearNuevaVenta()
    loop *[Más artículos]
        Vendedor->>S: introducirArticulo(codigo)
        S-->>Vendedor: precio, stock
    end
    Vendedor->>S: finalizarVenta()
    S-->>Vendedor: Total de la venta
    Vendedor->>S: realizarPago()
    S-->>Vendedor: Ticket de venta
```

### 5.2 Escenario: Registrar Ingreso de Equipo
*(Fiel a `docs/casos_de_uso/dss_ingreso_equipo.svg`)*

```mermaid
%%{init: {'sequence': {'mirrorActors': false}}}%%
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: iniciarNuevaOrden()
    Vendedor->>S: ingresarDatos(nombreYApellido, DNI, telefono, equipo)
    S-->>Vendedor: Datos del cliente y equipo
    loop [Más equipos]
        Vendedor->>S: ingresarDatosDelEquipo(equipo)
        S-->>Vendedor: Datos del equipo
    end
    Vendedor->>S: confirmarOrden()
    S-->>Vendedor: Orden de trabajo y duplicado
```

### 5.3 Escenario: Registrar Entrega del Equipo y Cobro del Servicio
*(Fiel a `docs/casos_de_uso/dss_entrega_equipo.svg`)*

```mermaid
%%{init: {'sequence': {'mirrorActors': false}}}%%
sequenceDiagram
    actor Vendedor
    participant S as :Sistema

    Vendedor->>S: iniciarEntrega()
    Vendedor->>S: ingresarNumeroDeOrden(nroOrden)
    S-->>Vendedor: Datos de Orden(cliente, equipo, presupuesto)
    Vendedor->>S: confirmarDetalleDeTrabajo()
    S-->>Vendedor: importe total
    Vendedor->>S: realizarPago()
    S-->>Vendedor: Ticket
```

---

## 6. Flujos de Proceso y Ciclo de Vida

### 6.1 BPD — Servicio Técnico Integrado
*(Fiel a `docs/empresa/diagrama_bpd.svg`)*

```mermaid
flowchart LR
    subgraph ClientePool["CLIENTE / USUARIO"]
        direction LR
        CL_SOL["Envío de Equipo y Solicitud"]
        CL_DEC["Evaluación y Decisión del Presupuesto"]
    end

    subgraph Recepcion["Recepción / Atención"]
        direction LR
        R_INI(("Ingreso de Equipo"))
        R_REG["Registrar Datos Personales y de Equipo"]
        R_DEV["Devolver Equipo"]
        R_FIN_R((("Fin: Rechazo")))
        R_VAL["Validar DNI y Entregar"]
    end

    subgraph Sistema["Sistema Automatizado"]
        direction LR
        S_OST["Generar OST y Comprobante"]
        S_DOC["Planilla de OST"]
        S_PRI["Asignar Prioridad"]
        S_INV[("Inventario")]
        S_VER["Verificar Stock y Calcular Total"]
        S_LINK["Enviar Link de Presupuesto"]
        S_ACEPTA{"¿Acepta?"}
        S_REP["Cambiar a En Reparación"]
        S_NOTIF["Notificar Retiro Listo"]
        S_FACT["Facturar y Cerrar OST"]
        S_FIN_E((("Fin: Éxito")))
    end

    subgraph Tecnico["Sector Técnico"]
        direction LR
        T_DIAG["Diagnóstico Profundo"]
        T_SCAN["Escanear Insumos C.B."]
        T_OPT["Reparación y Optimización"]
    end

    CL_SOL -. "Equipo y Solicitud" .-> R_INI
    R_INI --> R_REG
    R_REG --> S_OST
    S_OST -.- S_DOC
    S_OST --> S_PRI
    S_PRI --> T_DIAG
    T_DIAG --> T_SCAN
    T_SCAN --> S_INV
    S_INV --> S_VER
    S_VER --> S_LINK
    S_LINK -. "Presupuesto" .-> CL_DEC
    CL_DEC -. "Decisión" .-> S_ACEPTA
    S_LINK --> S_ACEPTA
    S_ACEPTA -- "Rechaza" --> R_DEV
    R_DEV --> R_FIN_R
    S_ACEPTA -- "Acepta" --> S_REP
    S_REP --> T_OPT
    T_OPT --> S_NOTIF
    S_NOTIF --> R_VAL
    R_VAL --> S_FACT
    S_FACT --> S_FIN_E
```

### 6.2 Visión General del Sistema — Sistema de Ventas N.C.
*(Fiel a `docs/requisitos/diagrama_vision_general.svg`)*

```mermaid
flowchart LR
    ENT["Pedido de venta"]
    SAL["Ticket"]

    subgraph SV["SISTEMA DE VENTAS N.C."]
        GV["Gestión de venta"]
        GPF["Gestión de pago y facturación"]
        INV[("Inventario")]
        VEN[("Ventas")]
    end

    ENT --> GV
    GV --> GPF
    GPF --> SAL
    GPF --> INV
    GPF --> VEN
    GV --> VEN
```

### 6.3 Flujo del Proceso de Venta
*(Fiel a `docs/requisitos/diagrama_proceso_venta.svg`)*

```mermaid
flowchart LR
    subgraph SISTEMA["SISTEMA"]
        direction LR
        S1["Verificar stock"]
        S2["Calcular total de compra"]
        S3["Calcular intereses"]
        S4["Registrar venta y Actualizar stock"]
        S5["Emitir ticket"]
    end

    subgraph VENDEDOR["VENDEDOR"]
        direction LR
        V1["Iniciar el pedido de venta"]
        V2["Informar monto"]
        V3{"¿Tarjeta?"}
        V4["Cobro en efectivo"]
        V5["Entregar ticket"]
    end

    subgraph CLIENTE["CLIENTE"]
        direction LR
        C1(("Inicio"))
        C2["Solicitar producto"]
        C3["Elegir método de pago"]
        C4["Recibir ticket"]
        C5((("Fin")))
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
```

### 6.4 Diagrama de Transición de Estados: Venta
*(Tomado de `docs/casos_de_uso/tercer_avance_tfi.md`)*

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

---

## 7. Modelo de Análisis — Capas BCE

### 7.0 Modelo de Análisis General (Arquitectura BCE)
*(Fiel a `docs/casos_de_uso/modelo_analisis_general.svg` — 6 `«boundary»`, 4 `«control»` y 10 `«entity»`)*

```mermaid
classDiagram
    %% ===== CAPA 1: BOUNDARY =====
    class IU_AccesoOperador {
        <<boundary>>
        +ingresarLegajo(legajo)
        +mostrarOperadorActivo()
    }
    class IU_ServicioTecnico {
        <<boundary>>
        +iniciarNuevaOrden()
        +buscarCliente(dniONombre)
        +cargarDatosClienteYEquipo()
        +agregarEquipo(equipo)
        +confirmarOrden()
    }
    class IU_EntregaOrden {
        <<boundary>>
        +iniciarEntrega()
        +ingresarNumeroOrden(nroOrden)
        +buscarOrden(nroOrdenODni)
        +confirmarDetalleTrabajo()
        +registrarPago(medioDePago, monto)
    }
    class IU_PuntoDeVenta {
        <<boundary>>
        +iniciarNuevaVenta()
        +ingresarArticulo(codigo, cantidad)
        +eliminarArticulo(codigo)
        +finalizarVenta()
        +confirmarCobro(medioDePago, monto)
    }
    class InterfazComandera {
        <<boundary>>
        +imprimirTicketVenta(venta)
        +imprimirOrdenDuplicado(orden)
        +imprimirTicketEntrega(orden, pago)
    }
    class InterfazSistemaCobro {
        <<boundary>>
        +solicitarAutorizacion(monto, medio)
        +recibirRespuestaPago()
    }

    %% ===== CAPA 2: CONTROL =====
    class GestorSesion {
        <<control>>
        +autenticarPorLegajo(legajo)
        +obtenerOperadorActual()
    }
    class GestorOrdenTrabajo {
        <<control>>
        +iniciarNuevaOrden()
        +ingresarDatos(nombre, apellido, dni, tel, dir, cp, equipo)
        +ingresarDatosDelEquipo(equipo)
        +confirmarOrden()
    }
    class GestorEntregaCobro {
        <<control>>
        +iniciarEntrega()
        +ingresarNumeroDeOrden(numOrden)
        +confirmarDetalleDeTrabajo()
        +realizarPago(medioDePago, monto)
    }
    class GestorVenta {
        <<control>>
        +crearNuevaVenta()
        +introducirArticulo(codigo, cantidad)
        +eliminarArticulo(codigo)
        +finalizarVenta()
        +realizarPago(medioDePago, monto)
    }

    %% ===== CAPA 3: ENTITY =====
    class Cliente {
        <<entity>>
        -nombre: String
        -apellido: String
        -dni: Integer
        -telefono: String
        -direccion: String
        -codigoPostal: String
        -correo: String [0..1]
    }
    class Tecnico {
        <<entity>>
        -legajo: String
        -nombre: String
        -apellido: String
    }
    class Vendedor {
        <<entity>>
        -legajo: String
        -nombre: String
        -apellido: String
    }
    class Pago {
        <<entity>>
        -monto: Moneda
        -medioDePago: String
    }
    class PoliticaComercial {
        <<entity>>
        -descuentoEfectivo: Decimal
        -descuentoEmpleado: Decimal
        -interesTarjeta: Decimal
    }
    class Equipo {
        <<entity>>
        -modelo: String
        -tipo: String
    }
    class OrdenDeTrabajo {
        <<entity>>
        -nroOrden: Integer
        -fechaRecepcion: Date
        -fechaAproxSalida: Date
        -fallaReportada: String
        -diagnostico: String
        -presupuesto: Moneda
        -estado: String
    }
    class Venta {
        <<entity>>
        -fecha: Date
        -hora: Time
        -subtotal: Moneda
        -descuento: Moneda
        -total: Moneda
        -estado: String
        +calcularTotales(politica)
    }
    class LineaDeVenta {
        <<entity>>
        -cantidad: Integer
        -precioUnitario: Moneda
        +calcularSubtotal()
    }
    class Producto {
        <<entity>>
        -codigo: String
        -nombre: String
        -precio: Moneda
        -stock: Integer
        +descontarStock(cantidad)
    }

    %% UI -> Control
    IU_AccesoOperador --> GestorSesion
    IU_ServicioTecnico --> GestorOrdenTrabajo
    IU_EntregaOrden --> GestorEntregaCobro
    IU_PuntoDeVenta --> GestorVenta

    %% Control -> Interfaces Externas
    GestorOrdenTrabajo --> InterfazComandera
    GestorEntregaCobro --> InterfazComandera
    GestorVenta --> InterfazComandera
    GestorEntregaCobro --> InterfazSistemaCobro
    GestorVenta --> InterfazSistemaCobro

    %% Control -> Entity
    GestorSesion --> Tecnico
    GestorSesion --> Vendedor
    GestorOrdenTrabajo --> Cliente
    GestorOrdenTrabajo --> Equipo
    GestorOrdenTrabajo --> OrdenDeTrabajo
    GestorOrdenTrabajo --> Tecnico
    GestorOrdenTrabajo --> Vendedor
    GestorEntregaCobro --> Vendedor
    GestorEntregaCobro --> OrdenDeTrabajo
    GestorEntregaCobro --> Venta
    GestorEntregaCobro --> Pago
    GestorVenta --> Vendedor
    GestorVenta --> Venta
    GestorVenta --> LineaDeVenta
    GestorVenta --> Pago
    GestorVenta --> Producto
    GestorVenta --> PoliticaComercial

    %% Entity <-> Entity (Dominio)
    Cliente "1" -- "*" Equipo : posee
    Equipo "1" -- "*" OrdenDeTrabajo : tiene
    Tecnico "1" -- "*" OrdenDeTrabajo : diagnostica o repara
    Vendedor "1" -- "*" OrdenDeTrabajo : registra o gestiona
    Vendedor "1" -- "*" Venta : registra
    OrdenDeTrabajo "0..1" -- "0..1" Venta : genera
    Venta "1" -- "1..*" Pago : se abona con
    Venta "1" -- "1..*" LineaDeVenta : contiene
    Producto "1" -- "*" LineaDeVenta : describe a
```

### 7.1 Registrar Venta
*(Fiel a `docs/casos_de_uso/modelo_analisis_venta.svg`)*

```mermaid
flowchart LR
    ACT(["Vendedor"])
    B_UI["«Boundary»<br/>:UI Punto de Venta"]
    C_VEN(["«Control»<br/>:Coordinador de Venta"])
    E_PROD[("«Entity»<br/>:Producto")]
    E_LDV[("«Entity»<br/>:Línea de Venta")]
    E_VEN[("«Entity»<br/>:Venta")]
    E_PAGO[("«Entity»<br/>:Pago")]
    B_PAG["«Boundary»<br/>:Interfaz Sistema de Pagos"]
    B_IMP["«Boundary»<br/>:Interfaz de Impresión"]
    EXT["«actor»<br/>Sistema de autorización de pagos"]

    ACT --- B_UI
    B_UI --- C_VEN
    C_VEN --- E_PROD
    C_VEN --- E_LDV
    C_VEN --- E_VEN
    C_VEN --- E_PAGO
    C_VEN --- B_PAG
    C_VEN --- B_IMP
    B_PAG --- EXT
```

### 7.2 Registrar Ingreso de Equipo
*(Fiel a `docs/casos_de_uso/modelo_analisis_ingreso.svg`)*

```mermaid
flowchart LR
    ACT(["Vendedor"])
    B_UI["«Boundary»<br/>:UI Ingreso de Equipo"]
    C_ING(["«Control»<br/>:Coordinador de Ingreso de Equipo"])
    E_CLI[("«Entity»<br/>:Cliente")]
    E_EQ[("«Entity»<br/>:Equipo")]
    E_OT[("«Entity»<br/>:Orden de Trabajo")]
    E_VEND[("«Entity»<br/>:Vendedor")]
    B_IMP["«Boundary»<br/>:Interfaz de Impresión"]

    ACT --- B_UI
    B_UI --- C_ING
    C_ING --- E_CLI
    C_ING --- E_EQ
    C_ING --- E_OT
    C_ING --- E_VEND
    C_ING --- B_IMP
```

### 7.3 Registrar Entrega de Equipo y Cobro del Servicio
*(Fiel a `docs/casos_de_uso/modelo_analisis_entrega.svg`)*

```mermaid
flowchart LR
    ACT(["Vendedor"])
    B_UI["«Boundary»<br/>:UI Entrega y Cobro"]
    C_ENT(["«Control»<br/>:Coordinador de Entrega y Cobro"])
    E_OT[("«Entity»<br/>:Orden de Trabajo")]
    E_CLI[("«Entity»<br/>:Cliente")]
    E_EQ[("«Entity»<br/>:Equipo")]
    E_TEC[("«Entity»<br/>:Técnico")]
    E_VEN[("«Entity»<br/>:Venta")]
    E_VEND[("«Entity»<br/>:Vendedor")]
    E_PAGO[("«Entity»<br/>:Pago")]
    B_PAG["«Boundary»<br/>:Interfaz Sistema de Pagos"]
    B_IMP["«Boundary»<br/>:Interfaz de Impresión"]
    EXT["«actor»<br/>Sistema de cobro"]

    ACT --- B_UI
    B_UI -- "IngresarNumeroDeOrden()" --- C_ENT
    C_ENT --- E_OT
    C_ENT --- E_VEN
    C_ENT --- E_PAGO
    C_ENT --- B_PAG
    C_ENT --- B_IMP
    E_OT --- E_CLI
    E_OT --- E_EQ
    E_OT --- E_TEC
    E_VEN --- E_VEND
    B_PAG --- EXT
```

---

## 8. Contratos de Operación (`CO1` a `CO12`)

*(Tomados íntegramente de `docs/casos_de_uso/tercer_avance_tfi.md`)*

| ID | Caso de Uso | Operación | Precondiciones | Postcondiciones |
|---|---|---|---|---|
| **CO1** | Registrar Venta | `CrearNuevaVenta()` | El vendedor está identificado y autenticado. | 1) Se creó una instancia de `Venta` `v` *(creación de instancias)*.<br/>2) `v` se asoció con el `Vendedor` actual *(formación de asociaciones)*.<br/>3) Los atributos de `v` se inicializan: `v.fecha` y `v.hora` con la fecha y hora actuales *(modificación de atributos)*.<br/>4) `v.estado` pasó a ser `"en curso"` *(modificación de atributos)*. |
| **CO2** | Registrar Venta | `IntroducirArticulo(codigo: Integer, cantidad: Integer)` | Hay una venta en curso. | 1) Se creó una instancia de `LineaDeVenta` `ldv` *(creación de instancias)*.<br/>2) `ldv` se asoció con la `Venta` actual *(formación de asociaciones)*.<br/>3) `ldv.cantidad` pasó a ser `cantidad` *(modificación de atributos)*.<br/>4) `ldv` se asoció con un `Producto`, en base a la coincidencia del código *(formación de asociaciones)*.<br/>5) `ldv.precioUnitario` pasó a ser el precio del `Producto` *(modificación de atributos)*. |
| **CO3** | Registrar Venta | `finalizarVenta()` | Hay una venta en curso con al menos una `LineaDeVenta`. | 1) `v.subtotal` pasó a ser la suma de (`precioUnitario × cantidad`) de todas las `LineaDeVenta` asociadas a `v` *(modificación de atributos)*.<br/>2) `v.descuento` pasó a ser el 10% de `v.subtotal` si `medioDePago` es efectivo, y `0` en caso contrario *(modificación de atributos)*.<br/>3) `v.total` pasó a ser `v.subtotal` menos `v.descuento` *(modificación de atributos)*.<br/>4) `v.estado` pasó a ser `"en espera de pago"` *(modificación de atributos)*. |
| **CO4** | Registrar Venta | `RealizarPago(medioDePago: String, monto: Moneda)` | Hay una venta finalizada, en espera de pago. | 1) Se creó una instancia de `Pago` `p` *(creación de instancias)*.<br/>2) `p.monto` pasó a ser `monto` *(modificación de atributos)*.<br/>3) `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.<br/>4) `p` se asoció con la `Venta` actual *(formación de asociaciones)*.<br/>5) `Producto.stock` disminuyó en la cantidad de cada `LineaDeVenta` de la `Venta`, para el `Producto` asociado a esa línea *(modificación de atributos)*.<br/>6) La `Venta` quedó registrada como completa *(modificación de atributos)*. |
| **CO5** | Registrar ingreso de equipo | `IniciarNuevaOrden()` | El vendedor está identificado y autenticado. | 1) Se creó una instancia de `OrdenDeTrabajo` `o` *(creación de instancias)*.<br/>2) `o` se asoció con el `Vendedor` actual *(formación de asociaciones)*.<br/>3) `o.fechaRecepcion` pasó a ser la fecha actual *(modificación de atributos)*. |
| **CO6** | Registrar ingreso de equipo | `IngresarDatos(nombre: String, apellido: String, DNI: Integer, telefono: Integer, equipo: String)` | Hay una orden de trabajo en curso. | 1) Si no existe un `Cliente` con ese `DNI`, se creó una instancia de `Cliente` `c` con `c.nombre = nombre`, `c.apellido = apellido`, `c.DNI = DNI` y `c.telefono = telefono` *(creación de instancias y modificación de atributos)*. Si ya existe, `c` es el `Cliente` existente.<br/>2) `c` se asoció con `o` *(formación de asociaciones)*.<br/>3) Se creó una instancia de `Equipo` `e` con `e.modelo = equipo` *(creación de instancias y modificación de atributos)*.<br/>4) `e` se asoció con `c` y con `o` *(formación de asociaciones)*. |
| **CO7** | Registrar ingreso de equipo | `ingresarDatosDelEquipo(equipo: String)` | Hay una orden de trabajo en curso con un `Cliente` asociado. | 1) Se creó una instancia de `Equipo` `e2` con `e2.modelo = equipo` *(creación de instancias y modificación de atributos)*.<br/>2) `e2` se asoció con `c` y con `o` *(formación de asociaciones)*. |
| **CO8** | Registrar ingreso de equipo | `ConfirmarOrden()` | Hay una orden de trabajo en curso con un `Cliente` y al menos un `Equipo` asociados. | 1) `o.nroOrden` pasó a ser un número único generado por el sistema *(modificación de atributos)*.<br/>2) `o.estado` pasó a ser `"recibida"` *(modificación de atributos)*. |
| **CO9** | Registrar entrega de equipo y cobro del servicio | `IniciarEntrega()` | El vendedor se encuentra autenticado en el sistema y no hay una entrega en curso. | 1) Se creó una instancia de `Venta` `v` *(creación de instancias)*.<br/>2) `v` se asoció con el `Vendedor` actual *(formación de asociaciones)*. |
| **CO10** | Registrar entrega de equipo y cobro del servicio | `IngresarNumeroDeOrden(numOrden: Integer)` | Hay una entrega en curso y existe una `OrdenDeTrabajo` con ese `nroOrden`. | 1) `v` se asoció con la `OrdenDeTrabajo` `o` cuyo `nroOrden` coincide con el ingresado *(formación de asociaciones)*. |
| **CO11** | Registrar entrega de equipo y cobro del servicio | `confirmarDetalleDeTrabajo()` | Hay una entrega en curso con una `OrdenDeTrabajo` identificada, con reparación finalizada y presupuesto aceptado. | 1) `v.fecha` y `v.hora` pasaron a ser la fecha y hora actuales *(modificación de atributos)*.<br/>2) `v.total` pasó a ser el presupuesto de `o` *(modificación de atributos)*. |
| **CO12** | Registrar entrega de equipo y cobro del servicio | `realizarPago(medioDePago: String, monto: Moneda)` | Hay una entrega en curso con el importe total ya calculado (`Venta` asociada a la `OrdenDeTrabajo`). | 1) Se creó una instancia de `Pago` `p` *(creación de instancias)*.<br/>2) `p.monto` pasó a ser `monto` *(modificación de atributos)*.<br/>3) `p.medioDePago` pasó a ser `medioDePago` *(modificación de atributos)*.<br/>4) `p` se asoció con la `Venta` de la entrega *(formación de asociaciones)*.<br/>5) `orden.estado` pasó a ser `"entregada"` *(modificación de atributos)*. |

---

## 9. Diccionario de Datos y Mapeo Dominio ↔ Implementación

### 9.1 Diccionario de Datos (9 entidades conceptuales)
*(Fuente: `docs/glosario/glosario_diccionario.md`)*

| Entidad | Atributo | Tipo / Formato | Longitud / Rango de Valores | Obligatorio |
|---|---|---|---|---|
| **Cliente** | `nombre` | `String` | 2 a 60 caracteres alfabéticos | Sí |
| **Cliente** | `apellido` | `String` | 2 a 60 caracteres alfabéticos | Sí |
| **Cliente** | `dni` | `Integer` / numérico | 7 a 8 dígitos positivos, único (`UK`) | Sí |
| **Cliente** | `telefono` | `String` / `Integer` | 7 a 15 dígitos | Sí |
| **Cliente** | `direccion` | `String` | 4 a 120 caracteres alfanuméricos | Sí |
| **Cliente** | `codigoPostal` | `String` | 4 a 8 caracteres alfanuméricos | Sí |
| **Cliente** | `correo` | `String` (email) | Formato `usuario@dominio` | No (opcional) |
| **Equipo** | `tipo` | `String` | 2 a 50 caracteres | Sí |
| **Equipo** | `modelo` | `String` | 2 a 100 caracteres alfanuméricos | Sí |
| **Vendedor** | `legajo` | `String` | Formato `LEG-0001` o numérico único (`UK`) | Sí |
| **Vendedor** | `nombre` | `String` | 2 a 60 caracteres | Sí |
| **Vendedor** | `apellido` | `String` | 2 a 60 caracteres | Sí |
| **Técnico** | `legajo` | `String` | Formato `LEG-0001` o numérico único (`UK`) | Sí |
| **Técnico** | `nombre` | `String` | 2 a 60 caracteres | Sí |
| **Técnico** | `apellido` | `String` | 2 a 60 caracteres | Sí |
| **OrdenDeTrabajo** | `nroDeOrden` | `Integer` (`IDENTITY`) | Entero `>= 1`, único e inmutable | Sí (auto) |
| **OrdenDeTrabajo** | `fechaDeRecepcion` | `Date` (`DD/MM/AAAA`) | Fecha actual de alta | Sí |
| **OrdenDeTrabajo** | `fechaAproximadaDeSalida` | `Date` (`DD/MM/AAAA`) | `>= fechaDeRecepcion` | No (opcional al alta) |
| **OrdenDeTrabajo** | `fallaReportada` | `Text` | Hasta 500 caracteres | Sí |
| **OrdenDeTrabajo** | `diagnostico` | `Text` | Hasta 1000 caracteres | No (en reparación) |
| **OrdenDeTrabajo** | `presupuesto` | `Decimal(12,2)` | `>= 0.00` | No (en reparación) |
| **OrdenDeTrabajo** | `estado` | `String` (Enum) | `PENDIENTE` (recibida), `EN_REPARACION`, `FINALIZADO`, `ENTREGADO` (entregada) | Sí |
| **Producto** | `codigo` | `String` | 1 a 50 caracteres, único (`PK`/`UK`) | Sí |
| **Producto** | `nombre` | `String` | 2 a 120 caracteres | Sí |
| **Producto** | `precio` | `Decimal(12,2)` | `> 0.00` | Sí |
| **Producto** | `stock` | `Integer` | Entero (habitualmente `>= 0`; alerta en negativo) | Sí |
| **LineaDeVenta** | `cantidad` | `Integer` | `>= 1` | Sí |
| **LineaDeVenta** | `precioUnitario` | `Decimal(12,2)` | `> 0.00` (congelado al momento de venta) | Sí |
| **Venta** | `fecha` | `Date` (`DD/MM/AAAA`) | Fecha actual del sistema | Sí |
| **Venta** | `hora` | `Time` (`HH:MM:SS`) | `00:00:00` a `23:59:59` (TZ Argentina) | Sí |
| **Venta** | `/subtotal` | `Decimal(12,2)` | Derivado: `SUM(precioUnitario × cantidad) > 0.00` | Sí |
| **Venta** | `descuento` | `Decimal(12,2)` | `>= 0.00` y `<= subtotal` (10% efectivo, 20% empleado) | Sí |
| **Venta** | `/total` | `Decimal(12,2)` | Derivado: `subtotal - descuento + interés >= 0.00` | Sí |
| **Venta** | `estado` | `String` (Enum) | `Escanear` / `"en curso"`, `Espera de pago`, `Aprobado`, `Cancelado` | Sí |
| **Pago** | `monto` | `Decimal(12,2)` | `> 0.00` | Sí |
| **Pago** | `medioDePago` | `String` (Enum) | `Efectivo`, `Transferencia`, `Tarjeta de crédito`, `Tarjeta de débito` | Sí |

### 9.2 Equivalencias Modelo de Análisis ↔ Implementación Real (`src/` y PostgreSQL 15)
*(Fuente: `docs/arquitectura/modelo_base_datos.md`)*

| Concepto de Análisis / Dominio | Implementación Real en `src/` y PostgreSQL (`nova_computacion`) |
|---|---|
| `Vendedor` y `Tecnico` (2 clases separadas) | Unificados en la tabla `EMPLEADO` (`id_empleado`, `legajo` UK `LEG-0001`, `nombre`, `apellido`, `rol` ∈ `VENDEDOR` \| `TECNICO`, `activo` baja lógica). |
| `Cliente` | Tabla `CLIENTE` (`id_cliente`, `dni` UK, `nombre`, `apellido`, `direccion`, `telefono`, `codigo_postal`, `correo` opcional). |
| `Equipo` + `OrdenDeTrabajo` | Tabla `ORDEN_TRABAJO` (`nro_orden` PK, `equipo`, `modelo`, `falla_reportada`, `diagnostico`, `presupuesto`, `costo_mano_obra`, `importe_total`, `estado_actual`, `id_cliente`, `id_tecnico`, `id_vendedor_registro`, `id_vendedor_entrega`, `fecha_entrega`, `nro_ticket_venta` FK/UK opcional `0..1`). |
| Trazabilidad de cambios y repuestos del taller | Tablas `HISTORIAL_ESTADOS_ORDEN` (`id_orden`, `estado`, `fecha`) y `REPUESTO_UTILIZADO` (`nro_orden`, `codigo_producto`, `cantidad`, `precio_unitario`) descontando stock de `PRODUCTO` en transacción ACID. |
| `Producto` | Tabla `PRODUCTO` (`codigo_producto` PK, `codigo_barras` UK, `nombre`, `precio`, `stock`, `activo` baja lógica). |
| `Venta` + `LineaDeVenta` | Tablas `VENTA` (`nro_ticket` PK, `fecha_hora` TZ `America/Argentina/Tucuman`, `subtotal`, `total`, `metodo_pago`, `descuento`, `interes`, `id_empleado`, `id_cliente` opcional) y `DETALLE_VENTA`. |
| `Pago` (Venta vs. Entrega de OST) | En ventas de mostrador se registra en `VENTA.metodo_pago` + `total`; en cobros de servicio técnico se persiste en `COBRO_ORDEN` (`nro_orden` FK/UK, `id_vendedor`, `monto`, `metodo_pago`, `fecha`) en transacción ACID al pasar a `ENTREGADO`. |
| Estados de `OrdenDeTrabajo` en Análisis (`recibida`, `diagnosticada`, `reparada`, `entregada`) | Máquina de estados estricta validada por dominio (`OrdenTrabajo.cambiarEstado`) y `CHECK` SQL: `PENDIENTE` (equiv. `recibida`) → `EN_REPARACION` (cubre diagnóstico, presupuesto y carga de repuestos) → `FINALIZADO` (equiv. `reparada`, bloqueada/inmutable tras sellar `costo_mano_obra > 0`) → `ENTREGADO` (equiv. `entregada`, estado terminal con `COBRO_ORDEN`). |
| Precisión monetaria (`Moneda` / `Decimal`) | Objeto de valor `Dinero` operando internamente en **centavos enteros** en `src/core/` para evitar errores IEEE-754. |
