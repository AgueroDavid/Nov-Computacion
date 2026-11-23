-- Migración idempotente y no destructiva: alineación con tercer_avance_tfi.md.
-- Puede ejecutarse de forma segura sobre una base de datos ya inicializada sin perder datos.

BEGIN;

-- 1. Cliente: agrega correo electrónico opcional (el código postal sigue siendo obligatorio).
ALTER TABLE cliente ADD COLUMN IF NOT EXISTS correo VARCHAR(150);

-- 2. Venta: persiste el subtotal histórico de la operación.
ALTER TABLE venta ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0;
UPDATE venta
SET subtotal = GREATEST(total + descuento - interes, 0)
WHERE subtotal = 0 AND total > 0;
ALTER TABLE venta DROP CONSTRAINT IF EXISTS ck_venta_subtotal_no_negativo;
ALTER TABLE venta ADD CONSTRAINT ck_venta_subtotal_no_negativo CHECK (subtotal >= 0);

-- 3. Orden de trabajo: asociación opcional 0..1 con Venta.
ALTER TABLE orden_trabajo ADD COLUMN IF NOT EXISTS nro_ticket_venta INTEGER;
ALTER TABLE orden_trabajo DROP CONSTRAINT IF EXISTS fk_orden_venta;
ALTER TABLE orden_trabajo
    ADD CONSTRAINT fk_orden_venta FOREIGN KEY (nro_ticket_venta)
    REFERENCES venta (nro_ticket) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_orden_nro_ticket_venta
    ON orden_trabajo (nro_ticket_venta)
    WHERE nro_ticket_venta IS NOT NULL;

COMMIT;
