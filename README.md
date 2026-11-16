# Nov@ Computación

Sistema de punto de venta e ingreso de equipos para servicio técnico. El backend expone una API REST para clientes, catálogo, ventas y órdenes de trabajo; el frontend React ofrece los flujos de recepción, reparación y cobro.

## Contenido

- [Arquitectura](#arquitectura)
- [Stack tecnológico](#stack-tecnológico)
- [Modelo de dominio](#modelo-de-dominio)
- [Interfaz](#interfaz-frontend)
- [API REST](#api-rest)
- [Puesta en marcha](#puesta-en-marcha)
- [Pruebas](#pruebas)
- [Estructura](#estructura-del-proyecto)

## Arquitectura

El backend aplica Clean Architecture, separando reglas de negocio de frameworks y mecanismos de persistencia:

1. **Dominio (`src/core`)**: entidades y reglas del negocio. No depende de Express ni de PostgreSQL. `Dinero` representa importes con centavos enteros para los cálculos de venta.
2. **Aplicación (`src/application`)**: casos de uso que coordinan entidades y puertos de persistencia. Incluye registrar ventas y órdenes, listar órdenes, cambiar su estado, registrar diagnóstico y presupuesto, agregar repuestos, finalizar reparaciones y entregar con cobro.
3. **Infraestructura (`src/infrastructure`)**: adaptadores PostgreSQL implementados con `pg`. Los repositorios encapsulan SQL y transacciones.
4. **Presentación (`src/api`)**: rutas y controladores Express que convierten solicitudes HTTP en llamadas a casos de uso y serializan las respuestas.
5. **Composition Root (`src/index.ts`)**: crea el pool, conecta repositorios, casos de uso y controladores mediante inyección manual de dependencias y monta las rutas.
6. **Frontend (`frontend/src`)**: interfaz React que consume la API mediante Axios.

Esta organización permite probar el dominio sin levantar HTTP ni PostgreSQL y reemplazar adaptadores sin introducir dependencias de infraestructura en las reglas centrales.

## Stack tecnológico

| Área | Tecnologías |
|---|---|
| Backend | Node.js, TypeScript, Express 5, `pg` (node-postgres), CORS |
| Base de datos | PostgreSQL 15, ejecutable localmente con Docker Compose |
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Axios |
| Estilos | Tailwind CSS 3, PostCSS, Autoprefixer |
| Pruebas | Jest 30, ts-jest, pruebas unitarias y de integración |

### Interfaz frontend

- `/servicio-tecnico`: busca clientes por nombre o apellido, selecciona técnicos por nombre, registra equipo/modelo/falla, fecha aproximada de salida e imprime las copias de recepción. El panel permite iniciar reparaciones, reasignar técnicos, registrar diagnóstico y presupuesto, administrar repuestos, consultar la línea de tiempo, finalizar, cobrar y entregar con impresión automática del comprobante.
- `/ventas`: selecciona al vendedor, busca productos por código de barras, permite cambiar cantidades y quitar líneas, muestra descuentos/interés según la política y confirma el cobro. La compra de empleado aplica el 20 %. Tras el cobro se imprime el ticket y, para tarjeta, incluye una línea punteada para firma.
- `/productos`: lista y busca el catálogo por código, código de barras o nombre; permite crear productos, editar código/nombre/precio, sumar unidades al stock y eliminar productos con baja lógica. Tras eliminar, `Ctrl+Z` (o el botón “Deshacer” del aviso) restaura el último producto eliminado. Si se vuelve a crear con el código o código de barras de un producto inactivo, el registro se reactiva y actualiza.
- `/personal`: administra el personal activo con legajo automático, nombre, apellido y rol; permite registrar, editar y dar de baja lógica a vendedores y técnicos sin perder su historial.
- `/gerencia`: presenta ventas del día, productos más vendidos y actividad de técnicos en tablas y gráficos simples.
- La navegación superior permite alternar entre Servicio Técnico, Punto de Venta, Productos, Personal y Gerencia.

## Modelo de dominio

### Entidades principales

- **Cliente**: identidad y datos de contacto; se asocia con órdenes de trabajo y opcionalmente con ventas.
- **Empleado**: identifica vendedores y técnicos con legajo automático (`LEG-0001`), nombre, apellido, rol (`VENDEDOR`, `TECNICO`) y estado activo para baja lógica.
- **Producto**: código interno, código de barras único, nombre, precio vigente, existencia de inventario y estado activo para baja lógica.
- **Venta**: agrega detalles, vendedor, cliente opcional, método de pago, descuentos, interés y total.
- **DetalleVenta**: producto, cantidad, precio unitario capturado y subtotal.
- **OrdenTrabajo**: cliente, técnico asignado, equipo, modelo, falla reportada, fecha de creación, estado, mano de obra y repuestos utilizados.
- **RepuestoUtilizado**: producto y cantidad utilizados en una orden; el precio unitario se conserva al persistir la línea.
- **HistorialEstado**: conserva cada transición en `historial_estados_orden` (`id_orden`, `estado`, `fecha`) dentro de la misma transacción que actualiza la orden.

### Estados y transiciones de una orden

Los estados son `PENDIENTE`, `EN_REPARACION`, `FINALIZADO` y `ENTREGADO`. Las transiciones válidas son:

```text
PENDIENTE ──► EN_REPARACION ──► FINALIZADO ──► ENTREGADO
```

No se permite entregar una orden directamente desde `PENDIENTE`. Una orden `ENTREGADO` es terminal. Al finalizar, el total de la orden se calcula como mano de obra más la suma de precio unitario por cantidad para cada repuesto.

### Reglas de venta

- En efectivo se aplica el descuento comercial configurado (10 % por defecto).
- La política de dominio contempla un descuento de empleado (20 %) y un porcentaje de interés para tarjeta de crédito.
- Las compras con tarjeta requieren que el comprobante esté firmado.
- La venta, sus detalles y las bajas de inventario se persisten dentro de una transacción SQL. Si falla una operación, se revierte la transacción.
- Si una venta excede las existencias, se permite que el stock termine negativo, de acuerdo con la extensión 4a.

El POS consulta `GET /api/ventas/politica` para reflejar los porcentajes configurados. La política predeterminada tiene 10 % de descuento en efectivo, 20 % para compradores empleados e interés de tarjeta en 0 %. Se configura con `INTERES_TARJETA_PORCENTAJE`, `DESCUENTO_EFECTIVO_PORCENTAJE` y `DESCUENTO_EMPLEADO_PORCENTAJE`.

## API REST

Base URL local: `http://localhost:3000`.

Todas las solicitudes con body deben usar `Content-Type: application/json`. Los errores de validación o de dominio suelen responder `400` con `{ "error": "..." }`.

| Método | Ruta | Descripción | Éxito |
|---|---|---|---|
| `GET` | `/api/ventas/politica` | Devuelve descuentos e interés configurados para el POS. | `200` |
| `POST` | `/api/ventas` | Registra una venta, sus detalles y actualiza stock transaccionalmente. | `201` |
| `GET` | `/api/productos?q=:texto` | Lista el catálogo o busca por código, código de barras o nombre. | `200` |
| `POST` | `/api/productos` | Crea un producto o reactiva uno inactivo con el mismo código o código de barras. | `201` / `200` |
| `PUT` | `/api/productos/:id` | Actualiza código, código de barras, nombre y/o precio de un producto. | `200` |
| `PATCH` | `/api/productos/:id/stock` | Suma una cantidad entera positiva al stock existente. | `200` |
| `DELETE` | `/api/productos/:id` | Aplica baja lógica (`activo = false`) sin borrar ventas históricas. | `200` |
| `PATCH` | `/api/productos/:id/restaurar` | Reactiva un producto dado de baja (`activo = true`). | `200` |
| `GET` | `/api/productos/:codigo` | Busca un producto activo por código interno o código de barras para el punto de venta. | `200` |
| `GET` | `/api/empleados` | Lista empleados activos con legajo, nombre, apellido y rol. | `200` |
| `POST` | `/api/empleados` | Registra un empleado; el legajo se genera automáticamente. | `201` |
| `PUT` | `/api/empleados/:id` | Actualiza nombre, apellido y/o rol de un empleado activo. | `200` |
| `DELETE` | `/api/empleados/:id` | Aplica baja lógica (`activo = false`) y conserva el historial asociado. | `200` |
| `GET` | `/api/clientes/buscar?q=:nombre` | Busca coincidencias parciales en nombre, apellido o nombre completo (`ILIKE`). | `200` |
| `POST` | `/api/clientes` | Registra un cliente con todos sus datos obligatorios. | `201` |
| `GET` | `/api/ordenes-trabajo` | Lista órdenes con cliente, falla, estado y costo total. | `200` |
| `POST` | `/api/ordenes-trabajo` | Registra una recepción de equipo en estado `PENDIENTE`. | `201` |
| `PATCH` | `/api/ordenes-trabajo/:id/tecnico` | Asigna un técnico existente a la orden. | `200` |
| `PATCH` | `/api/ordenes-trabajo/:id/estado` | Cambia el estado si la transición está permitida. | `200` |
| `POST` | `/api/ordenes-trabajo/:id/repuestos` | Agrega un repuesto y descuenta su stock dentro de una transacción. | `200` |
| `PATCH` | `/api/ordenes-trabajo/:id/diagnostico` | Registra diagnóstico y presupuesto de una orden en reparación. | `200` |
| `POST` | `/api/ordenes-trabajo/:id/finalizar` | Asigna mano de obra y pasa la orden a `FINALIZADO`. | `200` |
| `POST` | `/api/ordenes-trabajo/:id/entregar` | Registra la entrega y el cobro y pasa la orden a `ENTREGADO`. | `200` |
| `GET` | `/api/ordenes-trabajo/:id/historial` | Devuelve los estados de la orden y sus fechas de cambio. | `200` |
| `GET` | `/api/reportes/ventas-dia` | Totales y medios de pago del día, consolidando ventas y cobros técnicos entregados. | `200` |
| `GET` | `/api/reportes/top-productos` | Ranking histórico de productos por unidades e importe vendido. | `200` |
| `GET` | `/api/reportes/trabajos-tecnicos` | Órdenes por técnico, agrupadas por estado. | `200` |

### Registrar una venta

`POST /api/ventas`

```json
{
  "idEmpleado": 2,
  "metodoPago": "EFECTIVO",
  "detalles": [
    {
      "codigoProducto": "7790000000013",
      "cantidad": 2
    }
  ]
}
```

`codigoProducto` acepta el código interno o el código de barras. El precio y stock se consultan en el catálogo; el campo heredado `precioUnitario`, si se envía, no reemplaza el precio persistido. `metodoPago` acepta `EFECTIVO`, `TRANSFERENCIA` o `TARJETA_CREDITO`. Para tarjeta se debe enviar además `"comprobanteTarjetaFirmado": true`. La respuesta `201` incluye `nroTicket` y un mensaje de confirmación.

La consulta de catálogo acepta, por ejemplo, `GET /api/productos/7790000000013` y devuelve código interno, código de barras, nombre, precio unitario y stock. El listado `GET /api/productos?q=ram` devuelve las coincidencias parciales por código, código de barras o nombre, siempre ordenadas de forma ascendente por código.

Para crear un producto, `POST /api/productos` recibe `{ "codigo": "P002", "codigoBarras": "7790000000020", "nombre": "SSD 1 TB", "precioUnitario": 120000, "stock": 5 }`; `codigoBarras` es opcional y, si se omite, usa el código interno. Si el código o el código de barras pertenece a un producto inactivo, el registro se reactiva y actualiza con los datos enviados, respondiendo `200`; si pertenece a uno activo, responde `400`. `PUT /api/productos/P002` acepta los mismos campos de datos (sin stock) y usa el código actual como identificador. `PATCH /api/productos/P002/stock` recibe `{ "cantidad": 10 }` y suma atómicamente las unidades al stock, sin reemplazar el valor existente.

La eliminación es lógica: `DELETE /api/productos/P002` marca el producto como inactivo y `PATCH /api/productos/P002/restaurar` lo vuelve a activar. El listado y la búsqueda del punto de venta solo devuelven productos con `activo = true`; los registros inactivos permanecen en la tabla para conservar la integridad de ventas y repuestos históricos.

La búsqueda de clientes se realiza mientras se escribe, por ejemplo `GET /api/clientes/buscar?q=ana`. La recepción requiere seleccionar un cliente de los resultados; no acepta solo texto libre.

### Registrar una orden de trabajo

`POST /api/ordenes-trabajo`

```json
{
  "idCliente": 1,
  "idVendedor": 2,
  "idTecnico": 1,
  "equipo": "Notebook",
  "modelo": "ThinkPad E14",
  "fallaReportada": "El equipo no enciende",
  "fechaAproxSalida": "2026-11-20T23:59:00.000Z"
}
```

`idCliente` debe existir en `cliente`; `idVendedor` debe identificar un empleado con rol `VENDEDOR` y `idTecnico` uno con rol `TECNICO`. Equipo, modelo y falla son obligatorios; `fechaAproxSalida` es opcional y se imprime en el comprobante de recepción. La respuesta `201` incluye `nroOrden` y el estado inicial `PENDIENTE`.

### Registrar un cliente

`POST /api/clientes`

```json
{
  "nombre": "Ana",
  "apellido": "Pérez",
  "dni": "30200100",
  "direccion": "Av. Central 123",
  "telefono": "3514001000",
  "codigoPostal": "5000"
}
```

Los seis datos son obligatorios; DNI es único. La respuesta `201` incluye `idCliente` y los datos guardados.

### Gestionar personal

`POST /api/empleados`

```json
{
  "nombre": "Ana",
  "apellido": "García",
  "rol": "VENDEDOR"
}
```

`rol` solo acepta `VENDEDOR` o `TECNICO`. El legajo se genera automáticamente con el patrón `LEG-0001` y no se modifica desde la API. `PUT /api/empleados/:id` acepta cambios parciales de `nombre`, `apellido` y `rol`; `DELETE /api/empleados/:id` aplica baja lógica y el empleado deja de aparecer en `GET /api/empleados`, conservando sus ventas y órdenes históricas.

### Listar órdenes

`GET /api/ordenes-trabajo` devuelve un arreglo con esta forma:

```json
[
  {
    "nroOrden": 1,
    "idCliente": 1,
    "equipo": "Notebook",
    "modelo": "ThinkPad E14",
    "fallaReportada": "El equipo no enciende",
    "estado": "PENDIENTE",
    "costoTotal": 0,
    "fechaAproxSalida": "2026-11-20T23:59:00.000Z",
    "diagnostico": null,
    "presupuesto": null,
    "fechaEntrega": null,
    "metodoPagoEntrega": null
  }
]
```

### Cambiar el estado

`PATCH /api/ordenes-trabajo/1/estado`

```json
{ "estado": "EN_REPARACION", "idEmpleado": 1 }
```

El estado debe pertenecer al enum de órdenes y respetar el grafo de transiciones del dominio. Solo un empleado con rol `TECNICO` puede accionar el cambio; la entrega se realiza exclusivamente con `POST /:id/entregar`.

### Agregar un repuesto

`POST /api/ordenes-trabajo/1/repuestos`

```json
{
  "codigoProducto": "P001",
  "cantidad": 1,
  "idEmpleado": 1
}
```

`idEmpleado` debe identificar un técnico y la orden debe estar estrictamente en `EN_REPARACION`. La verificación de stock, el descuento en `producto`, la actualización del costo en `orden_trabajo` y el alta del repuesto se ejecutan en una única transacción con `ROLLBACK` ante cualquier fallo. La respuesta contiene `nroOrden`, `costoTotal` y `cantidadRepuestos`.

### Registrar diagnóstico y presupuesto

`PATCH /api/ordenes-trabajo/1/diagnostico`

```json
{ "diagnostico": "Placa de video dañada", "presupuesto": 45000, "idEmpleado": 1 }
```

Solo un técnico puede registrar el diagnóstico con la orden en `EN_REPARACION`. El diagnóstico y el presupuesto se guardan en la orden, se muestran en el panel y se imprimen en el comprobante de entrega.

### Finalizar una orden

`POST /api/ordenes-trabajo/1/finalizar`

```json
{ "costoManoObra": 12000, "idEmpleado": 1 }
```

El costo debe ser un número no negativo, `idEmpleado` debe identificar un técnico y la transición actual a `FINALIZADO` debe estar permitida. La respuesta incluye número, estado y costo total.

### Entregar y cobrar una orden

`POST /api/ordenes-trabajo/1/entregar`

```json
{ "idVendedor": 2, "metodoPago": "TRANSFERENCIA" }
```

Solo un empleado con rol `VENDEDOR` puede registrar la entrega de una orden en estado `FINALIZADO`. En una misma transacción se actualiza la orden a `ENTREGADO`, se guarda el cobro en `cobro_orden`, se asocia el vendedor y se agrega el estado al historial. La respuesta incluye `nroOrden`, `estado`, `importeCobrado`, `metodoPago`, `idVendedor` y `fechaEntrega`.

## Puesta en marcha

### Requisitos

- Node.js 20 o superior y npm.
- Docker con Docker Compose, o una instancia PostgreSQL 15 accesible.

Las credenciales predeterminadas de PostgreSQL son para desarrollo local; deben cambiarse para cualquier entorno compartido o desplegado.

### Base de datos

Desde la raíz del repositorio:

```bash
docker compose --project-directory . -f src/docker-compose.yml up -d
```

El esquema está en `src/infrastructure/database/init.sql`. En una base nueva, PostgreSQL lo ejecuta al inicializar el volumen. El script crea tablas, restricciones, índices, migra estados e historial de órdenes anteriores y agrega seeds de desarrollo: técnico `1` (Nov@ Técnico), vendedor `2` (Nov@ Vendedor), cliente `1`, clientes de ejemplo Ana Pérez y Luis Gómez, y producto `P001` (`código de barras = 7790000000013`, `precio = 50000`, `stock = 10`). Los inserts de seed son idempotentes. Si el volumen ya existía y se modificó el esquema, se puede volver a aplicar el script:

```bash
docker compose --project-directory . -f src/docker-compose.yml exec -T postgres \
  psql -U nova_admin -d nova_computacion < src/infrastructure/database/init.sql
```

### Backend

Instala dependencias desde la raíz:

```bash
npm install
```

Inicia la API en modo local:

```bash
npx --yes tsx src/index.ts
```

Por defecto el servidor escucha en `http://localhost:3000`.

### Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite muestra la URL local (por defecto `http://localhost:5173`). La interfaz consume el backend en `http://localhost:3000`; Express habilita CORS.

### Variables de entorno

El backend admite las siguientes variables y usa estos valores por defecto:

| Variable | Default |
|---|---|
| `PGHOST` | `localhost` |
| `PGPORT` | `5432` |
| `PGDATABASE` | `nova_computacion` |
| `PGUSER` | `nova_admin` |
| `PGPASSWORD` | `nova_password` |
| `PORT` | `3000` |
| `DESCUENTO_EFECTIVO_PORCENTAJE` | `10` |
| `DESCUENTO_EMPLEADO_PORCENTAJE` | `20` |
| `INTERES_TARJETA_PORCENTAJE` | `0` |

Para ejecutar las pruebas de integración contra otra base, se pueden configurar las mismas variables en el entorno antes de ejecutar Jest.

## Pruebas y build

Desde la raíz, con PostgreSQL disponible para las pruebas de integración:

```bash
npm test
```

Las pruebas unitarias de dominio y las de integración de repositorios están en `tests/`. Las pruebas de integración utilizan la base `nova_computacion`; algunas limpian tablas para preparar sus escenarios, por lo que `PGDATABASE` debe apuntar a una base de pruebas aislada, nunca a una base con datos de negocio.

Para verificar el frontend:

```bash
cd frontend
npm run build
npm run lint
```

## Estructura del proyecto

```text
src/
├── api/
│   ├── controllers/
│   └── routes/
├── application/
│   └── use-cases/
├── core/
│   ├── entities/
│   └── shared/
├── infrastructure/
│   ├── database/
│   └── repositories/
└── index.ts                 # Composition Root del backend

frontend/
└── src/
    ├── components/          # Formularios, tabla y modal de gestión
    ├── pages/
    ├── services/
    └── App.tsx              # React Router

tests/
├── integration/
└── *.test.ts
```
