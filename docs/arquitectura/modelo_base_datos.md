```mermaid
erDiagram
    CLIENTE ||--o{ ORDEN_TRABAJO : solicita
    CLIENTE ||--o{ VENTA : "realiza (opcional)"
    EMPLEADO ||--o{ VENTA : registra
    EMPLEADO ||--o{ ORDEN_TRABAJO : "recibe / diagnostica / entrega"
    VENTA ||--|{ DETALLE_VENTA : contiene
    PRODUCTO ||--o{ DETALLE_VENTA : "incluido en"
    ORDEN_TRABAJO ||--|{ HISTORIAL_ESTADOS_ORDEN : posee
    ORDEN_TRABAJO ||--o{ REPUESTO_UTILIZADO : consume
    PRODUCTO ||--o{ REPUESTO_UTILIZADO : "utilizado en"
    ORDEN_TRABAJO ||--o| COBRO_ORDEN : "se abona con"
    EMPLEADO ||--o{ COBRO_ORDEN : cobra
    VENTA |o--o| ORDEN_TRABAJO : "asociada (0..1)"

    CLIENTE {
        int id_cliente PK
        varchar dni UK
        varchar nombre
        varchar apellido
        varchar direccion
        varchar telefono
        varchar codigo_postal
        varchar correo "opcional"
    }
    EMPLEADO {
        int id_empleado PK
        varchar legajo UK
        varchar nombre
        varchar apellido
        varchar rol
        boolean activo
    }
    PRODUCTO {
        varchar codigo_producto PK
        varchar codigo_barras UK
        varchar nombre
        decimal precio
        int stock
        boolean activo
    }
    VENTA {
        int nro_ticket PK
        timestamp fecha_hora
        decimal subtotal
        decimal total
        varchar metodo_pago
        decimal descuento
        decimal interes
        int id_empleado FK
        int id_cliente FK
    }
    DETALLE_VENTA {
        int id_detalle PK
        int nro_ticket FK
        varchar codigo_producto FK
        int cantidad
        decimal precio_unitario
        decimal subtotal
    }
    ORDEN_TRABAJO {
        int nro_orden PK
        timestamp fecha_recepcion
        timestamp fecha_aprox_salida
        varchar equipo
        varchar modelo
        text falla_reportada
        text diagnostico
        decimal presupuesto
        decimal costo_mano_obra
        decimal importe_total
        varchar estado_actual
        int id_cliente FK
        int id_tecnico FK
        int id_vendedor_registro FK
        int id_vendedor_entrega FK
        timestamp fecha_entrega
        int nro_ticket_venta FK "UK opcional (0..1)"
    }
    HISTORIAL_ESTADOS_ORDEN {
        int id_historial PK
        int id_orden FK
        varchar estado
        timestamp fecha
    }
    REPUESTO_UTILIZADO {
        int id_repuesto_utilizado PK
        int nro_orden FK
        varchar codigo_producto FK
        int cantidad
        decimal precio_unitario
    }
    COBRO_ORDEN {
        int id_cobro PK
        int nro_orden FK "UK"
        int id_vendedor FK
        decimal monto
        varchar metodo_pago
        timestamp fecha
    }
```
