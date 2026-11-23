import cors from "cors";
import express from "express";
import { Pool } from "pg";
import { obtenerConfiguracionPostgres } from "./infrastructure/database/pg-config";
import {
  POLITICA_COMERCIAL_POR_DEFECTO,
  RegistrarVentaUseCase,
} from "./application/use-cases/registrar-venta.use-case";
import { VentaController } from "./api/controllers/venta.controller";
import { crearVentaRouter } from "./api/routes/venta.routes";
import { VentaRepository } from "./infrastructure/repositories/venta.repository";
import { RegistrarOrdenUseCase } from "./application/use-cases/registrar-orden.use-case";
import { OrdenTrabajoController } from "./api/controllers/orden-trabajo.controller";
import { crearOrdenTrabajoRouter } from "./api/routes/orden-trabajo.routes";
import { OrdenTrabajoRepository } from "./infrastructure/repositories/orden-trabajo.repository";
import { ProductoRepository } from "./infrastructure/repositories/producto.repository";
import { CambiarEstadoOrdenUseCase } from "./application/use-cases/cambiar-estado-orden.use-case";
import { AgregarRepuestoUseCase } from "./application/use-cases/agregar-repuesto.use-case";
import { FinalizarOrdenUseCase } from "./application/use-cases/finalizar-orden.use-case";
import { ListarOrdenesUseCase } from "./application/use-cases/listar-ordenes.use-case";
import { CrearClienteUseCase } from "./application/use-cases/crear-cliente.use-case";
import { BuscarClientesUseCase } from "./application/use-cases/buscar-clientes.use-case";
import { ActualizarClienteUseCase } from "./application/use-cases/actualizar-cliente.use-case";
import { ClienteController } from "./api/controllers/cliente.controller";
import { crearClienteRouter } from "./api/routes/cliente.routes";
import { ClienteRepository } from "./infrastructure/repositories/cliente.repository";
import { ObtenerProductoUseCase } from "./application/use-cases/obtener-producto.use-case";
import { ListarProductosUseCase } from "./application/use-cases/listar-productos.use-case";
import { CrearProductoUseCase } from "./application/use-cases/crear-producto.use-case";
import { ActualizarProductoUseCase } from "./application/use-cases/actualizar-producto.use-case";
import { IngresarStockProductoUseCase } from "./application/use-cases/ingresar-stock-producto.use-case";
import { EliminarProductoUseCase } from "./application/use-cases/eliminar-producto.use-case";
import { RestaurarProductoUseCase } from "./application/use-cases/restaurar-producto.use-case";
import { ProductoController } from "./api/controllers/producto.controller";
import { crearProductoRouter } from "./api/routes/producto.routes";
import { EmpleadoRepository } from "./infrastructure/repositories/empleado.repository";
import { ListarEmpleadosUseCase } from "./application/use-cases/listar-empleados.use-case";
import { CrearEmpleadoUseCase } from "./application/use-cases/crear-empleado.use-case";
import { ActualizarEmpleadoUseCase } from "./application/use-cases/actualizar-empleado.use-case";
import { EliminarEmpleadoUseCase } from "./application/use-cases/eliminar-empleado.use-case";
import { EmpleadoController } from "./api/controllers/empleado.controller";
import { crearEmpleadoRouter } from "./api/routes/empleado.routes";
import { AsignarTecnicoOrdenUseCase } from "./application/use-cases/asignar-tecnico-orden.use-case";
import { ListarHistorialOrdenUseCase } from "./application/use-cases/listar-historial-orden.use-case";
import { EntregarOrdenUseCase } from "./application/use-cases/entregar-orden.use-case";
import { RegistrarDiagnosticoOrdenUseCase } from "./application/use-cases/registrar-diagnostico-orden.use-case";
import { ReportesRepository } from "./infrastructure/repositories/reportes.repository";
import { ConsultarReportesUseCase } from "./application/use-cases/consultar-reportes.use-case";
import { ReportesController } from "./api/controllers/reportes.controller";
import { crearReportesRouter } from "./api/routes/reportes.routes";

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool(obtenerConfiguracionPostgres());

// Composition Root: conecta las implementaciones de infraestructura con la aplicación y la API.
const ventaRepository = new VentaRepository(pool);
const productoRepository = new ProductoRepository(pool);
const empleadoRepository = new EmpleadoRepository(pool);
function leerPorcentajeEnv(valor: string | undefined, defecto: number): number {
  if (valor === undefined || valor.trim() === "") return defecto;
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0 ? numero : defecto;
}

const politicaComercial = {
  descuentoEfectivoPorcentaje: leerPorcentajeEnv(
    process.env.DESCUENTO_EFECTIVO_PORCENTAJE,
    POLITICA_COMERCIAL_POR_DEFECTO.descuentoEfectivoPorcentaje,
  ),
  descuentoEmpleadoPorcentaje: leerPorcentajeEnv(
    process.env.DESCUENTO_EMPLEADO_PORCENTAJE,
    POLITICA_COMERCIAL_POR_DEFECTO.descuentoEmpleadoPorcentaje,
  ),
  interesTarjetaPorcentaje: leerPorcentajeEnv(
    process.env.INTERES_TARJETA_PORCENTAJE,
    POLITICA_COMERCIAL_POR_DEFECTO.interesTarjetaPorcentaje,
  ),
};
const registrarVentaUseCase = new RegistrarVentaUseCase(
  ventaRepository,
  productoRepository,
  empleadoRepository,
  politicaComercial,
);
const ventaController = new VentaController(registrarVentaUseCase);

app.use("/api/ventas", crearVentaRouter(ventaController));

const ordenTrabajoRepository = new OrdenTrabajoRepository(pool);
const registrarOrdenUseCase = new RegistrarOrdenUseCase(ordenTrabajoRepository, empleadoRepository);
const cambiarEstadoOrdenUseCase = new CambiarEstadoOrdenUseCase(
  ordenTrabajoRepository,
  empleadoRepository,
);
const agregarRepuestoUseCase = new AgregarRepuestoUseCase(
  ordenTrabajoRepository,
  productoRepository,
  empleadoRepository,
);
const finalizarOrdenUseCase = new FinalizarOrdenUseCase(
  ordenTrabajoRepository,
  empleadoRepository,
);
const listarOrdenesUseCase = new ListarOrdenesUseCase(ordenTrabajoRepository);
const asignarTecnicoOrdenUseCase = new AsignarTecnicoOrdenUseCase(
  ordenTrabajoRepository,
  empleadoRepository,
);
const listarHistorialOrdenUseCase = new ListarHistorialOrdenUseCase(ordenTrabajoRepository);
const entregarOrdenUseCase = new EntregarOrdenUseCase(
  ordenTrabajoRepository,
  empleadoRepository,
);
const registrarDiagnosticoOrdenUseCase = new RegistrarDiagnosticoOrdenUseCase(
  ordenTrabajoRepository,
  empleadoRepository,
);
const ordenTrabajoController = new OrdenTrabajoController(
  registrarOrdenUseCase,
  cambiarEstadoOrdenUseCase,
  agregarRepuestoUseCase,
  finalizarOrdenUseCase,
  listarOrdenesUseCase,
  asignarTecnicoOrdenUseCase,
  listarHistorialOrdenUseCase,
  entregarOrdenUseCase,
  registrarDiagnosticoOrdenUseCase,
);

app.use("/api/ordenes-trabajo", crearOrdenTrabajoRouter(ordenTrabajoController));

const clienteRepository = new ClienteRepository(pool);
const crearClienteUseCase = new CrearClienteUseCase(clienteRepository);
const buscarClientesUseCase = new BuscarClientesUseCase(clienteRepository);
const actualizarClienteUseCase = new ActualizarClienteUseCase(clienteRepository);
const clienteController = new ClienteController(
  crearClienteUseCase,
  buscarClientesUseCase,
  actualizarClienteUseCase,
);
app.use("/api/clientes", crearClienteRouter(clienteController));

const obtenerProductoUseCase = new ObtenerProductoUseCase(productoRepository);
const listarProductosUseCase = new ListarProductosUseCase(productoRepository);
const crearProductoUseCase = new CrearProductoUseCase(productoRepository);
const actualizarProductoUseCase = new ActualizarProductoUseCase(productoRepository);
const ingresarStockProductoUseCase = new IngresarStockProductoUseCase(productoRepository);
const eliminarProductoUseCase = new EliminarProductoUseCase(productoRepository);
const restaurarProductoUseCase = new RestaurarProductoUseCase(productoRepository);
const productoController = new ProductoController(
  obtenerProductoUseCase,
  listarProductosUseCase,
  crearProductoUseCase,
  actualizarProductoUseCase,
  ingresarStockProductoUseCase,
  eliminarProductoUseCase,
  restaurarProductoUseCase,
);
app.use("/api/productos", crearProductoRouter(productoController));

const listarEmpleadosUseCase = new ListarEmpleadosUseCase(empleadoRepository);
const crearEmpleadoUseCase = new CrearEmpleadoUseCase(empleadoRepository);
const actualizarEmpleadoUseCase = new ActualizarEmpleadoUseCase(empleadoRepository);
const eliminarEmpleadoUseCase = new EliminarEmpleadoUseCase(empleadoRepository);
const empleadoController = new EmpleadoController(
  listarEmpleadosUseCase,
  crearEmpleadoUseCase,
  actualizarEmpleadoUseCase,
  eliminarEmpleadoUseCase,
);
app.use("/api/empleados", crearEmpleadoRouter(empleadoController));

const reportesRepository = new ReportesRepository(pool);
const consultarReportesUseCase = new ConsultarReportesUseCase(reportesRepository);
const reportesController = new ReportesController(consultarReportesUseCase);
app.use("/api/reportes", crearReportesRouter(reportesController));

const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`Servidor Nov@ Computación corriendo en el puerto ${port}.`);
});

export { app, pool };
