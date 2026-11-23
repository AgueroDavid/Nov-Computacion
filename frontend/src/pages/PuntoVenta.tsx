import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import TicketVenta, { type DatosTicketVenta } from "../components/TicketVenta";
import { useAuth } from "../context/AuthContext";
import { listarEmpleados, type EmpleadoDTO } from "../services/empleado.service";

type MetodoPago = "EFECTIVO" | "TARJETA_CREDITO" | "TRANSFERENCIA";

interface ProductoCatalogo {
  codigoProducto: string;
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
  stock: number;
}

interface ItemCarrito extends ProductoCatalogo {
  cantidad: number;
}

interface VentaRegistradaRespuesta {
  nroTicket: number;
  subtotal: number;
  descuento: number;
  interes: number;
  total: number;
  mensaje: string;
}

interface PoliticaComercialDTO {
  descuentoEfectivoPorcentaje: number;
  descuentoEmpleadoPorcentaje: number;
  interesTarjetaPorcentaje: number;
}

interface ErrorApi {
  error?: string;
  message?: string;
}

const API_URL = "http://localhost:3000/api";
const POLITICA_PREDETERMINADA: PoliticaComercialDTO = {
  descuentoEfectivoPorcentaje: 10,
  descuentoEmpleadoPorcentaje: 20,
  interesTarjetaPorcentaje: 0,
};
const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

function obtenerError(error: unknown): string {
  if (axios.isAxiosError<ErrorApi>(error)) {
    return error.response?.data?.error
      ?? error.response?.data?.message
      ?? "No se pudo completar la operación.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function PuntoVenta() {
  const { operador } = useAuth();
  const [codigoEscaneado, setCodigoEscaneado] = useState("");
  const [cantidadIngreso, setCantidadIngreso] = useState("1");
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("EFECTIVO");
  const [idEmpleado, setIdEmpleado] = useState("");
  const [vendedores, setVendedores] = useState<EmpleadoDTO[]>([]);
  const [cargandoVendedores, setCargandoVendedores] = useState(true);
  const [compradorEsEmpleado, setCompradorEsEmpleado] = useState(false);
  const [comprobanteTarjetaFirmado, setComprobanteTarjetaFirmado] = useState(false);
  const [politicaComercial, setPoliticaComercial] = useState(POLITICA_PREDETERMINADA);
  const [buscandoProducto, setBuscandoProducto] = useState(false);
  const [confirmandoVenta, setConfirmandoVenta] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);
  const [ticket, setTicket] = useState<DatosTicketVenta | null>(null);
  const cerrarTicket = useCallback(() => setTicket(null), []);

  useEffect(() => {
    let activo = true;
    listarEmpleados()
      .then((empleados) => {
        if (!activo) return;
        const opcionesVenta = empleados.filter((empleado) => empleado.rol === "VENDEDOR");
        setVendedores(opcionesVenta);
        const vendedorAutenticado =
          operador?.rol === "VENDEDOR"
            ? opcionesVenta.find((v) => v.idEmpleado === operador.idEmpleado)
            : undefined;
        if (vendedorAutenticado) {
          setIdEmpleado(String(vendedorAutenticado.idEmpleado));
        } else if (opcionesVenta.length > 0) {
          setIdEmpleado(String(opcionesVenta[0]!.idEmpleado));
        }
      })
      .catch((error: unknown) => {
        if (activo) {
          setEsError(true);
          setMensaje(obtenerError(error));
        }
      })
      .finally(() => {
        if (activo) setCargandoVendedores(false);
      });

    return () => {
      activo = false;
    };
  }, [operador]);

  useEffect(() => {
    let activo = true;
    axios.get<PoliticaComercialDTO>(`${API_URL}/ventas/politica`)
      .then((respuesta) => {
        if (activo) setPoliticaComercial(respuesta.data);
      })
      .catch((error: unknown) => {
        if (!activo) return;
        setEsError(true);
        setMensaje(`No se pudo consultar la política de cobro: ${obtenerError(error)}`);
      });

    return () => {
      activo = false;
    };
  }, [operador]);

  const subtotal = useMemo(
    () => carrito.reduce((total, item) => total + item.precioUnitario * item.cantidad, 0),
    [carrito],
  );
  const descuentoPorcentaje = compradorEsEmpleado
    ? politicaComercial.descuentoEmpleadoPorcentaje
    : metodoPago === "EFECTIVO" ? politicaComercial.descuentoEfectivoPorcentaje : 0;
  const descuentoEstimado = Math.round(subtotal * descuentoPorcentaje) / 100;
  const totalAntesDeInteres = subtotal - descuentoEstimado;
  const interesEstimado = metodoPago === "TARJETA_CREDITO"
    ? Math.round(totalAntesDeInteres * politicaComercial.interesTarjetaPorcentaje) / 100
    : 0;
  const totalEstimado = totalAntesDeInteres + interesEstimado;

  async function agregarProducto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const codigo = codigoEscaneado.trim();
    if (!codigo) return;

    const cantidadSolicitada = Number(cantidadIngreso);
    if (!Number.isInteger(cantidadSolicitada) || cantidadSolicitada <= 0) {
      setEsError(true);
      setMensaje("La cantidad a agregar debe ser un número entero mayor a cero.");
      return;
    }

    setBuscandoProducto(true);
    setMensaje("");
    setEsError(false);
    try {
      const respuesta = await axios.get<ProductoCatalogo>(
        `${API_URL}/productos/${encodeURIComponent(codigo)}`,
      );
      const producto = respuesta.data;
      const cantidadActual = carrito.find(
        (item) => item.codigoProducto === producto.codigoProducto,
      )?.cantidad ?? 0;

      if (producto.stock >= 0 && cantidadActual + cantidadSolicitada > producto.stock) {
        throw new Error(`Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}.`);
      }

      setCarrito((actual) => {
        const existente = actual.findIndex(
          (item) => item.codigoProducto === producto.codigoProducto,
        );
        if (existente === -1) return [...actual, { ...producto, cantidad: cantidadSolicitada }];
        return actual.map((item, indice) =>
          indice === existente ? { ...item, cantidad: item.cantidad + cantidadSolicitada } : item,
        );
      });
      setCodigoEscaneado("");
      setCantidadIngreso("1");
    } catch (error) {
      setEsError(true);
      setMensaje(obtenerError(error));
    } finally {
      setBuscandoProducto(false);
    }
  }

  function cancelarVenta() {
    setCarrito([]);
    setCodigoEscaneado("");
    setCantidadIngreso("1");
    setMetodoPago("EFECTIVO");
    setCompradorEsEmpleado(false);
    setComprobanteTarjetaFirmado(false);
    setEsError(false);
    setMensaje("Venta cancelada. Carrito reiniciado.");
  }

  function cambiarCantidad(item: ItemCarrito, cantidad: number) {
    if (cantidad <= 0) {
      setCarrito((actual) => actual.filter((linea) => linea.codigoProducto !== item.codigoProducto));
      return;
    }
    if (!Number.isInteger(cantidad)) return;
    if (item.stock >= 0 && cantidad > item.stock) {
      setEsError(true);
      setMensaje(`Stock insuficiente para ${item.nombre}. Disponible: ${item.stock}.`);
      return;
    }
    setMensaje("");
    setCarrito((actual) => actual.map((linea) =>
      linea.codigoProducto === item.codigoProducto ? { ...linea, cantidad } : linea,
    ));
  }

  async function confirmarVenta() {
    if (carrito.length === 0) {
      setEsError(true);
      setMensaje("Agrega al menos un producto antes de confirmar la venta.");
      return;
    }
    if (!idEmpleado) {
      setEsError(true);
      setMensaje("Selecciona el vendedor que registra la operación.");
      return;
    }
    if (metodoPago === "TARJETA_CREDITO" && !comprobanteTarjetaFirmado) {
      setEsError(true);
      setMensaje("Confirma que el comprobante de tarjeta está firmado.");
      return;
    }

    setConfirmandoVenta(true);
    setMensaje("");
    setEsError(false);
    try {
      const respuesta = await axios.post<VentaRegistradaRespuesta>(`${API_URL}/ventas`, {
        idEmpleado: Number(idEmpleado),
        metodoPago,
        compradorEsEmpleado,
        comprobanteTarjetaFirmado,
        detalles: carrito.map((item) => ({
          codigoProducto: item.codigoProducto,
          cantidad: item.cantidad,
        })),
      });

      if (respuesta.status !== 200 && respuesta.status !== 201) {
        throw new Error("El servidor no confirmó la venta.");
      }

      const venta = respuesta.data;
      setTicket({
        ...venta,
        fecha: new Date().toISOString(),
        metodoPago,
        detalles: carrito.map((item) => ({
          codigoProducto: item.codigoProducto,
          codigoBarras: item.codigoBarras,
          nombre: item.nombre,
          cantidad: item.cantidad,
          precioUnitario: item.precioUnitario,
        })),
      });
      setMensaje(`Venta #${venta.nroTicket} registrada. Imprime y entrega el ticket al cliente.`);
      setCarrito([]);
      setCompradorEsEmpleado(false);
      setComprobanteTarjetaFirmado(false);
    } catch (error) {
      setEsError(true);
      setMensaje(obtenerError(error));
    } finally {
      setConfirmandoVenta(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Nov@ Computación
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Punto de Venta
          </h1>
          <p className="mt-2 text-slate-600">Escanea productos y confirma el cobro de forma segura.</p>
        </header>

        {mensaje && (
          <div
            className={`fixed right-6 top-20 z-50 flex max-w-md items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              esError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
            role={esError ? "alert" : "status"}
          >
            <span>{mensaje}</span>
            <button
              aria-label="Cerrar notificación"
              className="rounded px-1.5 text-base leading-none opacity-75 hover:opacity-100"
              type="button"
              onClick={() => setMensaje("")}
            >
              ×
            </button>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">Carrito de compras</h2>
              <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={agregarProducto}>
                <label className="sr-only" htmlFor="codigo-producto">Código de barras</label>
                <input
                  id="codigo-producto"
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  type="text"
                  value={codigoEscaneado}
                  onChange={(event) => setCodigoEscaneado(event.currentTarget.value)}
                  placeholder="Escanea o escribe el código de barras"
                  disabled={buscandoProducto || confirmandoVenta}
                />
                <label className="sr-only" htmlFor="cantidad-producto">Cantidad</label>
                <input
                  id="cantidad-producto"
                  aria-label="Cantidad"
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:w-24"
                  type="number"
                  min={1}
                  step={1}
                  value={cantidadIngreso}
                  onChange={(event) => setCantidadIngreso(event.currentTarget.value)}
                  disabled={buscandoProducto || confirmandoVenta}
                />
                <button
                  className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={buscandoProducto || confirmandoVenta || !codigoEscaneado.trim()}
                >
                  {buscandoProducto ? "Buscando…" : "Agregar"}
                </button>
              </form>
              <p className="mt-2 text-xs text-slate-500">Puedes presionar Enter después de escanear.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Código</th>
                    <th className="px-5 py-3">Producto</th>
                    <th className="px-5 py-3">Cantidad</th>
                    <th className="whitespace-nowrap px-5 py-3 text-right">Subtotal</th>
                    <th className="px-3 py-3"><span className="sr-only">Quitar</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {carrito.length === 0 ? (
                    <tr>
                      <td className="px-5 py-12 text-center text-sm text-slate-500" colSpan={5}>
                        Escanea un producto para comenzar la venta.
                      </td>
                    </tr>
                  ) : carrito.map((item) => (
                    <tr key={item.codigoProducto}>
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-600">
                        {item.codigoBarras}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-900">{item.nombre}</p>
                        <p className="text-xs text-slate-500">{formatoMoneda.format(item.precioUnitario)} c/u</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            className="h-7 w-7 rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                            type="button"
                            aria-label={`Quitar una unidad de ${item.nombre}`}
                            onClick={() => cambiarCantidad(item, item.cantidad - 1)}
                          >
                            −
                          </button>
                          <span className="min-w-5 text-center text-sm font-medium">{item.cantidad}</span>
                          <button
                            className="h-7 w-7 rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                            type="button"
                            aria-label={`Agregar una unidad de ${item.nombre}`}
                            onClick={() => cambiarCantidad(item, item.cantidad + 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-slate-900">
                        {formatoMoneda.format(item.precioUnitario * item.cantidad)}
                      </td>
                      <td className="px-3 py-4">
                        <button
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          type="button"
                          aria-label={`Eliminar ${item.nombre} del carrito`}
                          onClick={() => setCarrito((actual) => actual.filter((linea) => linea.codigoProducto !== item.codigoProducto))}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Panel de Cobro</h2>
            <div className="mt-5 space-y-3">
              <label className="block text-sm font-medium text-slate-700" htmlFor="empleado-venta">
                Vendedor
              </label>
              <select
                id="empleado-venta"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                value={idEmpleado}
                onChange={(event) => setIdEmpleado(event.currentTarget.value)}
                disabled={cargandoVendedores || vendedores.length === 0}
                required
              >
                <option value="" disabled>
                  {cargandoVendedores ? "Cargando vendedores…" : "Selecciona un vendedor"}
                </option>
                {vendedores.map((vendedor) => (
                  <option key={vendedor.idEmpleado} value={vendedor.idEmpleado}>
                    {vendedor.nombreCompleto}
                  </option>
                ))}
              </select>
              {!cargandoVendedores && vendedores.length === 0 && (
                <p className="mt-1 text-xs text-red-600">No hay vendedores disponibles.</p>
              )}

              <label className="block text-sm font-medium text-slate-700" htmlFor="metodo-pago">
                Método de pago
              </label>
              <select
                id="metodo-pago"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                value={metodoPago}
                onChange={(event) => setMetodoPago(event.currentTarget.value as MetodoPago)}
              >
                <option value="EFECTIVO">
                  Efectivo ({politicaComercial.descuentoEfectivoPorcentaje} % desc.)
                </option>
                <option value="TARJETA_CREDITO">
                  {politicaComercial.interesTarjetaPorcentaje > 0
                    ? `Tarjeta de crédito (${politicaComercial.interesTarjetaPorcentaje} % int.)`
                    : "Tarjeta de crédito"}
                </option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                  type="checkbox"
                  checked={compradorEsEmpleado}
                  onChange={(event) => setCompradorEsEmpleado(event.currentTarget.checked)}
                />
                Compra de empleado ({politicaComercial.descuentoEmpleadoPorcentaje} %)
              </label>

              {metodoPago === "TARJETA_CREDITO" && (
                <label className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  <input
                    type="checkbox"
                    checked={comprobanteTarjetaFirmado}
                    onChange={(event) => setComprobanteTarjetaFirmado(event.currentTarget.checked)}
                  />
                  Comprobante de operación firmado
                </label>
              )}
            </div>

            <div className="my-5 border-t border-dashed border-slate-300" />
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatoMoneda.format(subtotal)}</span>
              </div>
              {descuentoPorcentaje > 0 && (
                <div className="flex justify-between font-medium text-emerald-700">
                  <span>Descuento ({descuentoPorcentaje} %)</span>
                  <span>− {formatoMoneda.format(descuentoEstimado)}</span>
                </div>
              )}
              {metodoPago === "TARJETA_CREDITO" && (
                <p className="text-xs leading-relaxed text-slate-500">
                  Interés vigente ({politicaComercial.interesTarjetaPorcentaje} %): {formatoMoneda.format(interesEstimado)}
                </p>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
                <span>Total a cobrar</span>
                <span>{formatoMoneda.format(totalEstimado)}</span>
              </div>
            </div>

            <button
              className="mt-6 w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              onClick={() => void confirmarVenta()}
              disabled={carrito.length === 0 || !idEmpleado || confirmandoVenta || (metodoPago === "TARJETA_CREDITO" && !comprobanteTarjetaFirmado)}
            >
              {confirmandoVenta ? "Procesando…" : "Confirmar Venta"}
            </button>
            {carrito.length > 0 && (
              <button
                className="mt-2 w-full rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                type="button"
                onClick={cancelarVenta}
                disabled={confirmandoVenta}
              >
                Cancelar venta
              </button>
            )}
          </aside>
        </div>
      </div>

      {ticket && <TicketVenta ticket={ticket} onClose={cerrarTicket} />}
    </main>
  );
}
