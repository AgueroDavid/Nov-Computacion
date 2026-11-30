-- Esquema inicial de Nov@ Computación (PostgreSQL).
-- Venta + detalle + actualización de stock, y entrega + cobro, deben ejecutarse
-- desde la aplicación dentro de una misma transacción.

CREATE TABLE IF NOT EXISTS cliente (
    id_cliente      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dni             VARCHAR(20)  NOT NULL UNIQUE,
    nombre          VARCHAR(100) NOT NULL,
    apellido        VARCHAR(100) NOT NULL,
    direccion       VARCHAR(250) NOT NULL,
    telefono        VARCHAR(30)  NOT NULL,
    codigo_postal   VARCHAR(20)  NOT NULL,
    correo          VARCHAR(150),
    CONSTRAINT ck_cliente_dni_no_vacio CHECK (length(trim(dni)) > 0),
    CONSTRAINT ck_cliente_nombre_no_vacio CHECK (length(trim(nombre)) > 0),
    CONSTRAINT ck_cliente_apellido_no_vacio CHECK (length(trim(apellido)) > 0),
    CONSTRAINT ck_cliente_direccion_no_vacia CHECK (length(trim(direccion)) > 0),
    CONSTRAINT ck_cliente_telefono_no_vacio CHECK (length(trim(telefono)) > 0),
    CONSTRAINT ck_cliente_codigo_postal_no_vacio CHECK (length(trim(codigo_postal)) > 0)
);

CREATE TABLE IF NOT EXISTS empleado (
    id_empleado INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    legajo      VARCHAR(20) GENERATED ALWAYS AS (
        'LEG-' || lpad(id_empleado::text, 4, '0')
    ) STORED,
    nombre      VARCHAR(100) NOT NULL,
    apellido    VARCHAR(100) NOT NULL,
    rol         VARCHAR(30)  NOT NULL,
    activo      BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_empleado_nombre_no_vacio CHECK (length(trim(nombre)) > 0),
    CONSTRAINT ck_empleado_apellido_no_vacio CHECK (length(trim(apellido)) > 0),
    CONSTRAINT ck_empleado_rol CHECK (rol IN ('VENDEDOR', 'TECNICO'))
);

CREATE TABLE IF NOT EXISTS producto (
    codigo_producto VARCHAR(50)  PRIMARY KEY,
    codigo_barras   VARCHAR(100) NOT NULL,
    nombre          VARCHAR(200) NOT NULL,
    precio          NUMERIC(12, 2) NOT NULL,
    stock           INTEGER NOT NULL,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_producto_codigo_barras UNIQUE (codigo_barras),
    CONSTRAINT ck_producto_codigo_no_vacio CHECK (length(trim(codigo_producto)) > 0),
    CONSTRAINT ck_producto_codigo_barras_no_vacio CHECK (length(trim(codigo_barras)) > 0),
    CONSTRAINT ck_producto_nombre_no_vacio CHECK (length(trim(nombre)) > 0),
    CONSTRAINT ck_producto_precio_no_negativo CHECK (precio >= 0)
    -- Stock puede ser negativo cuando se completa una venta con faltante (extensión 4a).
);

CREATE TABLE IF NOT EXISTS venta (
    nro_ticket      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fecha_hora      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal        NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total           NUMERIC(12, 2) NOT NULL,
    metodo_pago     VARCHAR(30) NOT NULL,
    descuento       NUMERIC(12, 2) NOT NULL DEFAULT 0,
    interes         NUMERIC(12, 2) NOT NULL DEFAULT 0,
    id_empleado     INTEGER NOT NULL,
    id_cliente      INTEGER,
    CONSTRAINT ck_venta_subtotal_no_negativo CHECK (subtotal >= 0),
    CONSTRAINT ck_venta_total_no_negativo CHECK (total >= 0),
    CONSTRAINT ck_venta_descuento_no_negativo CHECK (descuento >= 0),
    CONSTRAINT ck_venta_interes_no_negativo CHECK (interes >= 0),
    CONSTRAINT ck_venta_metodo_pago CHECK (metodo_pago IN ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA_CREDITO')),
    CONSTRAINT fk_venta_empleado FOREIGN KEY (id_empleado)
        REFERENCES empleado (id_empleado) ON DELETE RESTRICT,
    CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente (id_cliente) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS detalle_venta (
    id_detalle       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nro_ticket       INTEGER NOT NULL,
    codigo_producto  VARCHAR(50) NOT NULL,
    cantidad         INTEGER NOT NULL,
    precio_unitario  NUMERIC(12, 2) NOT NULL,
    subtotal         NUMERIC(12, 2) NOT NULL,
    CONSTRAINT ck_detalle_cantidad_positiva CHECK (cantidad > 0),
    CONSTRAINT ck_detalle_precio_no_negativo CHECK (precio_unitario >= 0),
    CONSTRAINT ck_detalle_subtotal_no_negativo CHECK (subtotal >= 0),
    CONSTRAINT ck_detalle_subtotal_calculado CHECK (subtotal = cantidad * precio_unitario),
    CONSTRAINT fk_detalle_venta FOREIGN KEY (nro_ticket)
        REFERENCES venta (nro_ticket) ON DELETE RESTRICT,
    CONSTRAINT fk_detalle_producto FOREIGN KEY (codigo_producto)
        REFERENCES producto (codigo_producto) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS orden_trabajo (
    nro_orden             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fecha_recepcion       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_aprox_salida    TIMESTAMP WITH TIME ZONE,
    equipo                VARCHAR(150) NOT NULL,
    modelo                VARCHAR(150) NOT NULL,
    falla_reportada       TEXT NOT NULL,
    diagnostico           TEXT,
    presupuesto           NUMERIC(12, 2),
    costo_mano_obra       NUMERIC(12, 2) NOT NULL DEFAULT 0,
    importe_total         NUMERIC(12, 2),
    estado_actual         VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
    id_cliente            INTEGER NOT NULL,
    id_tecnico            INTEGER NOT NULL,
    id_vendedor_registro  INTEGER,
    id_vendedor_entrega   INTEGER,
    fecha_entrega         TIMESTAMP WITH TIME ZONE,
    nro_ticket_venta      INTEGER,
    CONSTRAINT ck_orden_equipo_no_vacio CHECK (length(trim(equipo)) > 0),
    CONSTRAINT ck_orden_modelo_no_vacio CHECK (length(trim(modelo)) > 0),
    CONSTRAINT ck_orden_estado CHECK (estado_actual IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO')),
    CONSTRAINT ck_orden_presupuesto_no_negativo CHECK (presupuesto IS NULL OR presupuesto >= 0),
    CONSTRAINT ck_orden_mano_obra_no_negativa CHECK (costo_mano_obra >= 0),
    CONSTRAINT ck_orden_importe_no_negativo CHECK (importe_total IS NULL OR importe_total >= 0),
    CONSTRAINT ck_orden_fecha_aprox CHECK (fecha_aprox_salida IS NULL OR fecha_aprox_salida >= fecha_recepcion),
    CONSTRAINT fk_orden_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente (id_cliente) ON DELETE RESTRICT,
    CONSTRAINT fk_orden_tecnico FOREIGN KEY (id_tecnico)
        REFERENCES empleado (id_empleado) ON DELETE RESTRICT,
    CONSTRAINT fk_orden_vendedor_registro FOREIGN KEY (id_vendedor_registro)
        REFERENCES empleado (id_empleado) ON DELETE RESTRICT,
    CONSTRAINT fk_orden_vendedor_entrega FOREIGN KEY (id_vendedor_entrega)
        REFERENCES empleado (id_empleado) ON DELETE RESTRICT,
    CONSTRAINT fk_orden_venta FOREIGN KEY (nro_ticket_venta)
        REFERENCES venta (nro_ticket) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS historial_estado (
    id_historial  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nro_orden     INTEGER NOT NULL,
    estado        VARCHAR(30) NOT NULL,
    fecha_cambio  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_historial_estado CHECK (estado IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO')),
    CONSTRAINT fk_historial_orden FOREIGN KEY (nro_orden)
        REFERENCES orden_trabajo (nro_orden) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS historial_estados_orden (
    id_historial INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_orden     INTEGER NOT NULL,
    estado       VARCHAR(30) NOT NULL,
    fecha        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_historial_estados_orden_estado
        CHECK (estado IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO')),
    CONSTRAINT fk_historial_estados_orden_orden FOREIGN KEY (id_orden)
        REFERENCES orden_trabajo (nro_orden) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS repuesto_utilizado (
    id_repuesto_utilizado INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nro_orden             INTEGER NOT NULL,
    codigo_producto       VARCHAR(50) NOT NULL,
    cantidad              INTEGER NOT NULL,
    precio_unitario       NUMERIC(12, 2) NOT NULL,
    CONSTRAINT ck_repuesto_cantidad_positiva CHECK (cantidad > 0),
    CONSTRAINT ck_repuesto_precio_no_negativo CHECK (precio_unitario >= 0),
    CONSTRAINT fk_repuesto_orden FOREIGN KEY (nro_orden)
        REFERENCES orden_trabajo (nro_orden) ON DELETE RESTRICT,
    CONSTRAINT fk_repuesto_producto FOREIGN KEY (codigo_producto)
        REFERENCES producto (codigo_producto) ON DELETE RESTRICT
);

-- Cobro registrado al entregar el equipo. Se inserta en la misma transacción
-- que registra fecha_entrega y vendedor manteniendo la orden en FINALIZADO.
CREATE TABLE IF NOT EXISTS cobro_orden (
    id_cobro     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nro_orden    INTEGER NOT NULL UNIQUE,
    id_vendedor  INTEGER NOT NULL,
    monto        NUMERIC(12, 2) NOT NULL,
    metodo_pago  VARCHAR(30) NOT NULL,
    fecha        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_cobro_monto_no_negativo CHECK (monto >= 0),
    CONSTRAINT ck_cobro_metodo_pago CHECK (metodo_pago IN ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA_CREDITO')),
    CONSTRAINT fk_cobro_orden FOREIGN KEY (nro_orden)
        REFERENCES orden_trabajo (nro_orden) ON DELETE RESTRICT,
    CONSTRAINT fk_cobro_vendedor FOREIGN KEY (id_vendedor)
        REFERENCES empleado (id_empleado) ON DELETE RESTRICT
);

-- Migra las restricciones existentes también cuando el esquema ya estaba creado
-- por una versión anterior del init.sql.
ALTER TABLE producto ADD COLUMN IF NOT EXISTS codigo_barras VARCHAR(100);
UPDATE producto
SET codigo_barras = codigo_producto
WHERE codigo_barras IS NULL OR length(trim(codigo_barras)) = 0;
ALTER TABLE producto ALTER COLUMN codigo_barras SET NOT NULL;
ALTER TABLE producto DROP CONSTRAINT IF EXISTS uq_producto_codigo_barras;
ALTER TABLE producto ADD CONSTRAINT uq_producto_codigo_barras UNIQUE (codigo_barras);
ALTER TABLE producto DROP CONSTRAINT IF EXISTS ck_producto_codigo_barras_no_vacio;
ALTER TABLE producto ADD CONSTRAINT ck_producto_codigo_barras_no_vacio
    CHECK (length(trim(codigo_barras)) > 0);

-- Baja lógica: los productos inactivos se conservan para no romper las ventas históricas.
ALTER TABLE producto ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE cliente ADD COLUMN IF NOT EXISTS correo VARCHAR(150);
ALTER TABLE cliente ALTER COLUMN nombre SET NOT NULL;
ALTER TABLE cliente ALTER COLUMN apellido SET NOT NULL;
ALTER TABLE cliente ALTER COLUMN dni SET NOT NULL;
ALTER TABLE cliente ALTER COLUMN direccion SET NOT NULL;
ALTER TABLE cliente ALTER COLUMN telefono SET NOT NULL;
ALTER TABLE cliente ALTER COLUMN codigo_postal SET NOT NULL;
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_dni_no_vacio;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_dni_no_vacio CHECK (length(trim(dni)) > 0);
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_nombre_no_vacio;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_nombre_no_vacio CHECK (length(trim(nombre)) > 0);
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_apellido_no_vacio;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_apellido_no_vacio CHECK (length(trim(apellido)) > 0);
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_direccion_no_vacia;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_direccion_no_vacia CHECK (length(trim(direccion)) > 0);
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_telefono_no_vacio;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_telefono_no_vacio CHECK (length(trim(telefono)) > 0);
ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_codigo_postal_no_vacio;
ALTER TABLE cliente ADD CONSTRAINT ck_cliente_codigo_postal_no_vacio CHECK (length(trim(codigo_postal)) > 0);

-- Subtotal histórico en venta (alineación con Modelo de Dominio).
ALTER TABLE venta ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0;
UPDATE venta
SET subtotal = GREATEST(total + descuento - interes, 0)
WHERE subtotal = 0 AND total > 0;
ALTER TABLE venta DROP CONSTRAINT IF EXISTS ck_venta_subtotal_no_negativo;
ALTER TABLE venta ADD CONSTRAINT ck_venta_subtotal_no_negativo CHECK (subtotal >= 0);

ALTER TABLE empleado ADD COLUMN IF NOT EXISTS apellido VARCHAR(100);
UPDATE empleado SET apellido = 'No especificado' WHERE apellido IS NULL OR length(trim(apellido)) = 0;
ALTER TABLE empleado ALTER COLUMN apellido SET NOT NULL;
ALTER TABLE empleado DROP CONSTRAINT IF EXISTS ck_empleado_apellido_no_vacio;
ALTER TABLE empleado ADD CONSTRAINT ck_empleado_apellido_no_vacio CHECK (length(trim(apellido)) > 0);

-- Legajo automático y baja lógica: los empleados inactivos se conservan para el historial.
ALTER TABLE empleado ADD COLUMN IF NOT EXISTS legajo VARCHAR(20)
    GENERATED ALWAYS AS ('LEG-' || lpad(id_empleado::text, 4, '0')) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS uq_empleado_legajo ON empleado (legajo);
ALTER TABLE empleado ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE empleado DROP CONSTRAINT IF EXISTS ck_empleado_rol;
ALTER TABLE empleado ADD CONSTRAINT ck_empleado_rol
    CHECK (rol IN ('VENDEDOR', 'TECNICO'));

ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS fecha_aprox_salida TIMESTAMP WITH TIME ZONE;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS diagnostico TEXT;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS presupuesto NUMERIC(12, 2);
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS falla_reportada TEXT;
UPDATE orden_trabajo
SET falla_reportada = COALESCE(diagnostico, 'Falla no registrada en el esquema anterior')
WHERE falla_reportada IS NULL;
ALTER TABLE orden_trabajo ALTER COLUMN falla_reportada SET NOT NULL;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS id_tecnico INTEGER REFERENCES empleado (id_empleado) ON DELETE RESTRICT;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS costo_mano_obra NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS fecha_entrega TIMESTAMP WITH TIME ZONE;
ALTER TABLE orden_trabajo
    ADD COLUMN IF NOT EXISTS nro_ticket_venta INTEGER;
ALTER TABLE orden_trabajo
    DROP CONSTRAINT IF EXISTS fk_orden_venta;
ALTER TABLE orden_trabajo
    ADD CONSTRAINT fk_orden_venta FOREIGN KEY (nro_ticket_venta)
    REFERENCES venta (nro_ticket) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_orden_nro_ticket_venta
    ON orden_trabajo (nro_ticket_venta)
    WHERE nro_ticket_venta IS NOT NULL;
UPDATE orden_trabajo
SET equipo = COALESCE(NULLIF(trim(equipo), ''), 'Equipo no especificado'),
    modelo = COALESCE(NULLIF(trim(modelo), ''), 'Modelo no especificado')
WHERE equipo IS NULL OR modelo IS NULL OR length(trim(equipo)) = 0 OR length(trim(modelo)) = 0;
ALTER TABLE orden_trabajo ALTER COLUMN equipo SET NOT NULL;
ALTER TABLE orden_trabajo ALTER COLUMN modelo SET NOT NULL;
ALTER TABLE orden_trabajo ALTER COLUMN fecha_aprox_salida DROP NOT NULL;
ALTER TABLE orden_trabajo ALTER COLUMN id_vendedor_registro DROP NOT NULL;

ALTER TABLE orden_trabajo DROP CONSTRAINT IF EXISTS ck_orden_equipo_no_vacio;
ALTER TABLE orden_trabajo
    ADD CONSTRAINT ck_orden_equipo_no_vacio CHECK (length(trim(equipo)) > 0);
ALTER TABLE orden_trabajo DROP CONSTRAINT IF EXISTS ck_orden_modelo_no_vacio;
ALTER TABLE orden_trabajo
    ADD CONSTRAINT ck_orden_modelo_no_vacio CHECK (length(trim(modelo)) > 0);

ALTER TABLE orden_trabajo DROP CONSTRAINT IF EXISTS ck_orden_estado;
UPDATE orden_trabajo
SET estado_actual = CASE estado_actual
    WHEN 'RECIBIDA' THEN 'PENDIENTE'
    WHEN 'DIAGNOSTICADA' THEN 'EN_REPARACION'
    WHEN 'REPARADA' THEN 'FINALIZADO'
    WHEN 'ESPERANDO_REPUESTO' THEN 'EN_REPARACION'
    ELSE 'FINALIZADO'
END
WHERE estado_actual NOT IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO');
ALTER TABLE orden_trabajo
    ADD CONSTRAINT ck_orden_estado
    CHECK (estado_actual IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO'));
ALTER TABLE orden_trabajo ALTER COLUMN estado_actual SET DEFAULT 'PENDIENTE';

ALTER TABLE historial_estado DROP CONSTRAINT IF EXISTS ck_historial_estado;
UPDATE historial_estado
SET estado = CASE estado
    WHEN 'RECIBIDA' THEN 'PENDIENTE'
    WHEN 'DIAGNOSTICADA' THEN 'EN_REPARACION'
    WHEN 'REPARADA' THEN 'FINALIZADO'
    WHEN 'ESPERANDO_REPUESTO' THEN 'EN_REPARACION'
    ELSE estado
END
WHERE estado IN ('RECIBIDA', 'DIAGNOSTICADA', 'REPARADA', 'ESPERANDO_REPUESTO');
DELETE FROM historial_estado
WHERE estado NOT IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO');
ALTER TABLE historial_estado
    ADD CONSTRAINT ck_historial_estado
    CHECK (estado IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO'));

ALTER TABLE historial_estados_orden
    DROP CONSTRAINT IF EXISTS ck_historial_estados_orden_estado;
UPDATE historial_estados_orden
SET estado = 'EN_REPARACION'
WHERE estado = 'ESPERANDO_REPUESTO';
DELETE FROM historial_estados_orden
WHERE estado NOT IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO');
ALTER TABLE historial_estados_orden
    ADD CONSTRAINT ck_historial_estados_orden_estado
    CHECK (estado IN ('PENDIENTE', 'EN_REPARACION', 'FINALIZADO'));

-- Copia una sola vez el historial legado al nombre de tabla especificado por SDD.
INSERT INTO historial_estados_orden (id_orden, estado, fecha)
SELECT nro_orden, estado, fecha_cambio
FROM historial_estado
WHERE NOT EXISTS (SELECT 1 FROM historial_estados_orden);

-- Índices para búsquedas por relaciones y consultas habituales de operación.
CREATE INDEX IF NOT EXISTS ix_venta_fecha_hora ON venta (fecha_hora);
CREATE INDEX IF NOT EXISTS ix_venta_empleado ON venta (id_empleado);
CREATE INDEX IF NOT EXISTS ix_venta_cliente ON venta (id_cliente) WHERE id_cliente IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_detalle_venta_ticket ON detalle_venta (nro_ticket);
CREATE INDEX IF NOT EXISTS ix_detalle_venta_producto ON detalle_venta (codigo_producto);
CREATE INDEX IF NOT EXISTS ix_producto_activo ON producto (activo) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS ix_empleado_activo ON empleado (activo) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS ix_orden_cliente ON orden_trabajo (id_cliente);
CREATE INDEX IF NOT EXISTS ix_orden_tecnico ON orden_trabajo (id_tecnico);
CREATE INDEX IF NOT EXISTS ix_orden_vendedor_registro ON orden_trabajo (id_vendedor_registro);
CREATE INDEX IF NOT EXISTS ix_orden_vendedor_entrega ON orden_trabajo (id_vendedor_entrega)
    WHERE id_vendedor_entrega IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_orden_estado ON orden_trabajo (estado_actual);
CREATE INDEX IF NOT EXISTS ix_historial_orden_fecha ON historial_estado (nro_orden, fecha_cambio);
CREATE INDEX IF NOT EXISTS ix_historial_estados_orden_fecha ON historial_estados_orden (id_orden, fecha);
CREATE INDEX IF NOT EXISTS ix_repuesto_orden ON repuesto_utilizado (nro_orden);
CREATE INDEX IF NOT EXISTS ix_repuesto_producto ON repuesto_utilizado (codigo_producto);
CREATE INDEX IF NOT EXISTS ix_cobro_orden_vendedor ON cobro_orden (id_vendedor);

-- Datos iniciales de desarrollo. ON CONFLICT evita duplicarlos al reinicializar.
INSERT INTO empleado (id_empleado, nombre, apellido, rol)
OVERRIDING SYSTEM VALUE
VALUES (1, 'Nov@', 'Técnico', 'TECNICO')
ON CONFLICT (id_empleado) DO NOTHING;

INSERT INTO empleado (id_empleado, nombre, apellido, rol)
OVERRIDING SYSTEM VALUE
VALUES (2, 'Nov@', 'Vendedor', 'VENDEDOR')
ON CONFLICT (id_empleado) DO NOTHING;

-- Migra los nombres de los empleados de desarrollo al nuevo branding.
UPDATE empleado SET nombre = 'Nov@' WHERE nombre = 'Nova';

INSERT INTO cliente (
    id_cliente,
    dni,
    nombre,
    apellido,
    direccion,
    telefono,
    codigo_postal
)
OVERRIDING SYSTEM VALUE
VALUES (1, '99999999', 'Cliente', 'Prueba', 'Dirección de prueba 1', '1100000000', '1000')
ON CONFLICT (id_cliente) DO NOTHING;

-- El cliente base usa ID explícito; adelanta la secuencia antes de clientes automáticos.
SELECT setval(
    pg_get_serial_sequence('cliente', 'id_cliente'),
    GREATEST(COALESCE((SELECT MAX(id_cliente) FROM cliente), 1), 1),
    true
);

INSERT INTO cliente (dni, nombre, apellido, direccion, telefono, codigo_postal)
VALUES ('30200100', 'Ana', 'Pérez', 'Av. Central 123', '3514001000', '5000')
ON CONFLICT (dni) DO NOTHING;

INSERT INTO cliente (dni, nombre, apellido, direccion, telefono, codigo_postal)
VALUES ('28999887', 'Luis', 'Gómez', 'San Martín 456', '3514002000', '5001')
ON CONFLICT (dni) DO NOTHING;

INSERT INTO producto (codigo_producto, codigo_barras, nombre, precio, stock)
VALUES ('P001', '7790000000013', 'Producto de prueba', 50000.00, 10)
ON CONFLICT (codigo_producto) DO NOTHING;

-- Sincroniza las secuencias de identidad después de insertar explícitamente ID 1.
SELECT setval(
    pg_get_serial_sequence('empleado', 'id_empleado'),
    GREATEST(COALESCE((SELECT MAX(id_empleado) FROM empleado), 1), 1),
    true
);
SELECT setval(
    pg_get_serial_sequence('cliente', 'id_cliente'),
    GREATEST(COALESCE((SELECT MAX(id_cliente) FROM cliente), 1), 1),
    true
);
