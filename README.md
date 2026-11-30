# Nov@ Computación

Sistema integral de **Punto de Venta** y **Servicio Técnico** desarrollado como Trabajo Final Integrador (TFI). Combina una API REST en Node.js/TypeScript con arquitectura limpia, persistencia transaccional en PostgreSQL 15 y una aplicación web en React/Vite/Tailwind.

## Contenido

- [Módulos del sistema](#módulos-del-sistema)
- [Arquitectura y stack tecnológico](#arquitectura-y-stack-tecnológico)
- [Puesta en marcha](#puesta-en-marcha)
- [API REST](#api-rest)
- [Testing y validaciones](#testing-y-validaciones)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Documentación del TFI](#documentación-del-tfi)

---

## Módulos del sistema

La interfaz web (`frontend/`) organiza la operación diaria en cinco vistas principales accesibles desde la barra de navegación:

- **Punto de Venta (`/ventas`)**: selección de vendedor, cliente opcional, búsqueda de productos por código interno o código de barras, ajuste de cantidades y cobro en `EFECTIVO`, `TRANSFERENCIA` o `TARJETA_CREDITO`. Aplica la política comercial vigente (descuento en efectivo, descuento para empleados e interés con tarjeta, configurable vía API), admite stock negativo por faltante (extensión 4a), exige firma en comprobantes de tarjeta y genera el ticket imprimible.
- **Servicio Técnico (`/servicio-tecnico`)**: recepción de equipos con búsqueda, alta y edición de clientes (incluyendo correo electrónico opcional), asignación de técnico, fecha aproximada de salida e impresión de comprobantes. Gestiona el ciclo completo de reparación con una máquina de estados estricta:
  ```text
  PENDIENTE ──► EN_REPARACION ──► FINALIZADO
  ```
  Permite reasignar técnico, registrar diagnóstico y presupuesto, cargar repuestos con descuento atómico de stock, asociar opcionalmente un ticket de venta (`0..1`), consultar la línea de tiempo (`historial_estados_orden`), finalizar con mano de obra y registrar la entrega con cobro (`cobro_orden`) en una única transacción.
- **Productos (`/productos`)**: alta, búsqueda y edición de catálogo por código interno, código de barras o nombre; ingreso atómico de stock; baja lógica (`activo = false`) sin alterar ventas o repuestos históricos; restauración rápida (`Ctrl+Z` / botón *Deshacer*) y reactivación automática al volver a registrar un código o código de barras inactivo.
- **Personal (`/personal`)**: administración de vendedores (`VENDEDOR`) y técnicos (`TECNICO`) con legajo autogenerado (`LEG-0001`), edición de datos y baja lógica conservando el historial operativo.
- **Dashboard de Gerencia (`/gerencia`)**: consolida los ingresos de `venta` y `cobro_orden` en horario de Argentina (`America/Argentina/Tucuman`) para evitar saltos de día o mes en UTC. Incluye selector compacto **Día | Mes** (`<input type="date" />` y `<input type="month" />`), desglose por medio de pago, ranking histórico de productos más vendidos y estado de órdenes por técnico.

---

## Arquitectura y stack tecnológico

El backend sigue **Clean Architecture**, desacoplando las reglas de dominio de Express y PostgreSQL:

1. **Dominio (`src/core`)**: entidades (`Cliente`, `Empleado`, `Producto`, `Venta`, `DetalleVenta`, `OrdenTrabajo`, `HistorialEstado`) y utilidades compartidas (`Dinero` en centavos enteros y manejo de fechas/meses en `America/Argentina/Tucuman`).
2. **Aplicación (`src/application`)**: casos de uso y puertos de repositorio que orquestan las reglas del negocio.
3. **Infraestructura (`src/infrastructure`)**: repositorios PostgreSQL con transacciones SQL (`BEGIN`/`COMMIT`/`ROLLBACK`), esquema inicial, migraciones y configuración de `Pool` con aislamiento de pruebas.
4. **Presentación (`src/api`)**: rutas y controladores Express que validan parámetros HTTP y serializan respuestas JSON.
5. **Composition Root (`src/index.ts`)**: inyección manual de dependencias, configuración de Express/CORS y registro de rutas.

| Capa | Tecnologías |
|---|---|
| **Backend** | Node.js (ESM), TypeScript 5.9, Express 5, `pg` (node-postgres), CORS |
| **Frontend** | React 19, TypeScript, Vite 8, React Router 7, Axios, Tailwind CSS 3, PostCSS, Autoprefixer |
| **Base de datos** | PostgreSQL 15 (`postgres:15-alpine`) en Docker (`nova_db`, puerto `5432`) |
| **Calidad y pruebas** | Jest 30, `ts-jest`, `oxlint` |

---

## Puesta en marcha

### Requisitos previos

- **Node.js** 20 o superior y **npm**.
- **Docker** y **Docker Compose** (o una instancia local de PostgreSQL 15).

### 1. Levantar PostgreSQL con Docker

Desde la raíz del repositorio:

```bash
docker compose up -d
```

Esto inicia el contenedor `nova_db` en `localhost:5432` con zona horaria `America/Argentina/Tucuman` y volumen persistente `pgdata`.

### 2. Esquema inicial y migraciones

- **Base nueva**: PostgreSQL ejecuta automáticamente `src/infrastructure/database/init.sql` al crear el volumen, generando tablas, restricciones, índices y datos semilla idempotentes (técnico `1`, vendedor `2`, clientes de prueba y producto `P001`).
- **Base existente**: tanto el esquema inicial como la migración disponible (`src/infrastructure/database/migrations/001_alineacion_tfi.sql`, idempotente y no destructiva) pueden aplicarse sin perder datos:

```bash
docker exec -i nova_db psql -U nova_admin -d nova_computacion -v ON_ERROR_STOP=1 < src/infrastructure/database/init.sql
docker exec -i nova_db psql -U nova_admin -d nova_computacion -v ON_ERROR_STOP=1 < src/infrastructure/database/migrations/001_alineacion_tfi.sql
```

### 3. Variables de entorno

El backend y Docker Compose admiten las siguientes variables (todas con valores por defecto para desarrollo local):

| Variable | Valor por defecto | Uso |
|---|---|---|
| `PGHOST` | `localhost` | Host de PostgreSQL |
| `PGPORT` | `5432` | Puerto de PostgreSQL |
| `PGDATABASE` | `nova_computacion` | Base de datos de desarrollo (`nova_computacion_test` en `NODE_ENV=test`) |
| `PGDATABASE_TEST` | `nova_computacion_test` | Base exclusiva para pruebas de integración |
| `PGUSER` | `nova_admin` | Usuario de PostgreSQL |
| `PGPASSWORD` | `nova_password` | Contraseña de PostgreSQL (solo desarrollo local) |
| `TZ` / `PGTZ` | `America/Argentina/Tucuman` | Zona horaria del contenedor `nova_db` y sesiones PostgreSQL |
| `PORT` | `3000` | Puerto HTTP de la API Express |
| `DESCUENTO_EFECTIVO_PORCENTAJE` | `10` | Porcentaje de descuento por pago en efectivo |
| `DESCUENTO_EMPLEADO_PORCENTAJE` | `20` | Porcentaje de descuento para compras de empleados |
| `INTERES_TARJETA_PORCENTAJE` | `0` | Porcentaje de interés para tarjeta de crédito |

### 4. Iniciar Backend y Frontend

**Backend (desarrollo):**

```bash
npm install
npx --yes tsx src/index.ts
```

La API queda disponible en `http://localhost:3000`.

**Frontend (desarrollo):**

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Vite sirve la interfaz en `http://localhost:5173` (consumiendo la API en `http://localhost:3000`).

**Frontend (build de producción y vista previa):**

```bash
npm --prefix frontend run build
npm --prefix frontend run preview
```

---

## API REST

URL base local: `http://localhost:3000`. Las solicitudes con cuerpo utilizan `Content-Type: application/json` y los errores de validación devuelven `{ "error": "..." }`.

### Ventas (`/api/ventas`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/ventas/politica` | Obtiene los porcentajes vigentes de descuentos e interés. |
| `PUT` | `/api/ventas/politica` | Actualiza en memoria la política comercial de descuentos e interés. |
| `POST` | `/api/ventas` | Registra una venta, sus detalles y actualiza el stock en una transacción. |

### Clientes (`/api/clientes`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/clientes/buscar?q=:texto` | Busca clientes por coincidencia parcial en nombre o apellido (mínimo 2 caracteres). |
| `POST` | `/api/clientes` | Registra un cliente (DNI único y correo electrónico opcional). |
| `PUT` | `/api/clientes/:id` | Actualiza datos de un cliente existente. |

### Productos (`/api/productos`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/productos?q=:texto` | Lista productos activos ordenados por código o filtra por código, código de barras o nombre. |
| `GET` | `/api/productos/:codigo` | Obtiene un producto activo por código interno o código de barras. |
| `POST` | `/api/productos` | Crea un producto o reactiva uno inactivo con el mismo código o código de barras. |
| `PUT` | `/api/productos/:id` | Actualiza código interno, código de barras, nombre y/o precio. |
| `PATCH` | `/api/productos/:id/stock` | Suma atómicamente una cantidad entera positiva al stock actual. |
| `DELETE` | `/api/productos/:id` | Aplica baja lógica (`activo = false`) preservando el historial. |
| `PATCH` | `/api/productos/:id/restaurar` | Reactiva un producto dado de baja (`activo = true`). |

### Personal (`/api/empleados`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/empleados` | Lista empleados activos con legajo autogenerado, nombre, apellido y rol. |
| `POST` | `/api/empleados` | Registra un empleado (`VENDEDOR` o `TECNICO`). |
| `PUT` | `/api/empleados/:id` | Actualiza nombre, apellido y/o rol de un empleado activo. |
| `DELETE` | `/api/empleados/:id` | Aplica baja lógica (`activo = false`) conservando su historial. |

### Servicio Técnico (`/api/ordenes-trabajo`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/ordenes-trabajo` | Lista las órdenes con cliente, técnico, estado, costos, repuestos y datos de entrega. |
| `POST` | `/api/ordenes-trabajo` | Registra el ingreso de un equipo en estado `PENDIENTE`. |
| `GET` | `/api/ordenes-trabajo/:id/historial` | Devuelve la línea de tiempo de transiciones de estado. |
| `PATCH` | `/api/ordenes-trabajo/:id/tecnico` | Asigna o reasigna un técnico a la orden. |
| `PATCH` | `/api/ordenes-trabajo/:id/estado` | Cambia el estado respetando las transiciones válidas y el rol técnico. |
| `PATCH` | `/api/ordenes-trabajo/:id/diagnostico` | Registra diagnóstico y presupuesto sobre una orden en `EN_REPARACION`. |
| `POST` | `/api/ordenes-trabajo/:id/repuestos` | Agrega un repuesto y descuenta su stock dentro de una transacción. |
| `POST` | `/api/ordenes-trabajo/:id/finalizar` | Carga el costo de mano de obra y pasa la orden a `FINALIZADO`. |
| `POST` | `/api/ordenes-trabajo/:id/entregar` | Registra entrega (`fecha_entrega`) y cobro (`cobro_orden`) en una transacción ACID manteniendo la orden en `FINALIZADO` (rechaza doble cobro con HTTP 409). |

### Reportes (`/api/reportes`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/reportes/ventas-dia?fecha=YYYY-MM-DD` | Consolida ventas y cobros técnicos del día en `America/Argentina/Tucuman` (por defecto hoy; también acepta `?periodo=mes&mes=YYYY-MM`). |
| `GET` | `/api/reportes/ventas-mensuales?mes=YYYY-MM` | Consolida ingresos, cantidad de operaciones y medios de pago de un mes completo en `America/Argentina/Tucuman` (por defecto el mes actual). |
| `GET` | `/api/reportes/top-productos` | Ranking histórico de los 10 productos más vendidos por unidades e importe. |
| `GET` | `/api/reportes/trabajos-tecnicos` | Resumen de órdenes agrupadas por técnico y estado. |

---

## Testing y validaciones

### Validaciones estáticas y build

```bash
# Typecheck del backend y tests
npx tsc --noEmit

# Lint del frontend (oxlint)
npm --prefix frontend run lint

# Typecheck + build de producción del frontend
npm --prefix frontend run build
```

### Suite de tests (`npm test`)

Los tests están en `tests/` (unitarios en `tests/*.test.ts` y de integración en `tests/integration/*.test.ts`).

- **Aislamiento de base de datos**: el script `npm test` ejecuta Jest con `NODE_ENV=test` y carga `tests/setup-test-db.ts` junto con `src/infrastructure/database/pg-config.ts`, forzando el uso exclusivo de **`nova_computacion_test`**. Existe una guarda de seguridad que aborta la ejecución si se intenta apuntar a `nova_computacion` o a cualquier otra base, protegiendo los datos locales dado que las pruebas de integración limpian tablas entre escenarios.
- **Preparación de `nova_computacion_test`** (una sola vez dentro del contenedor `nova_db`):

```bash
docker exec nova_db psql -U nova_admin -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE nova_computacion_test;"
docker exec -i nova_db psql -U nova_admin -d nova_computacion_test -v ON_ERROR_STOP=1 < src/infrastructure/database/init.sql
docker exec -i nova_db psql -U nova_admin -d nova_computacion_test -v ON_ERROR_STOP=1 < src/infrastructure/database/migrations/001_alineacion_tfi.sql
```

- **Ejecución:**

```bash
# Suite completa (unitarios + integración contra nova_computacion_test)
npm test

# Solo tests unitarios (sin requerir PostgreSQL)
npm test -- --testPathIgnorePatterns=tests/integration
```

---

## Estructura del proyecto

```text
.
├── docker-compose.yml              # Servicio PostgreSQL 15 (nova_db, TZ Argentina)
├── docs/                           # Documentación académica del TFI
├── frontend/
│   └── src/
│       ├── components/             # Modales, formularios, tickets e impresión
│       ├── pages/                  # ServicioTecnico, PuntoVenta, GestionProductos, GestionEmpleados, DashboardGerencia
│       ├── services/               # Clientes HTTP (Axios)
│       └── App.tsx                 # Enrutamiento (React Router)
├── src/
│   ├── api/
│   │   ├── controllers/            # Controladores Express
│   │   └── routes/                 # Definición de rutas REST
│   ├── application/
│   │   ├── ports/                  # Contratos de persistencia
│   │   └── use-cases/              # Casos de uso por módulo
│   ├── core/
│   │   ├── entities/               # Entidades de dominio
│   │   └── shared/                 # Dinero y utilidades de fecha/mes Argentina
│   ├── infrastructure/
│   │   ├── database/               # init.sql, migrations/ y pg-config.ts
│   │   └── repositories/           # Repositorios PostgreSQL
│   └── index.ts                    # Composition Root del backend
└── tests/
    ├── integration/                # Tests de repositorios contra nova_computacion_test
    ├── setup-test-db.ts            # Guarda de seguridad para Jest
    └── *.test.ts                   # Tests unitarios de dominio, casos de uso y controladores
```

---

## Documentación del TFI

- [Tercer Avance TFI — Casos de Uso y Diseño](docs/casos_de_uso/tercer_avance_tfi.md)
- [Modelo de Base de Datos](docs/arquitectura/modelo_base_datos.md)
- [Documento de Visión](docs/requisitos/documento_vision.md)
- [Especificación Complementaria](docs/requisitos/especificacion_complementaria.md)
