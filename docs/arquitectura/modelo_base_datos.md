erDiagram
    CLIENTE ||--o{ ORDEN_TRABAJO : solicita
    CLIENTE ||--o{ VENTA : "realiza (opcional)"
    EMPLEADO ||--o{ VENTA : registra
    EMPLEADO ||--o{ ORDEN_TRABAJO : "recibe / entrega"
    VENTA ||--|{ DETALLE_VENTA : contiene
    PRODUCTO ||--o{ DETALLE_VENTA : "incluido en"
    ORDEN_TRABAJO ||--|{ HISTORIAL_ESTADO : posee

    CLIENTE {
        int id_cliente PK
        varchar dni UK
        varchar nombre
        varchar apellido
        varchar direccion
        varchar telefono
        varchar codigo_postal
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
        varchar nombre
        decimal precio
        int stock
    }
    VENTA {
        int nro_ticket PK
        timestamp fecha_hora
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
        text diagnostico
        decimal presupuesto
        decimal importe_total
        varchar estado_actual
        int id_cliente FK
        int id_vendedor_registro FK
        int id_vendedor_entrega FK
    }
    HISTORIAL_ESTADO {
        int id_historial PK
        int nro_orden FK
        varchar estado
        timestamp fecha_cambio
    }