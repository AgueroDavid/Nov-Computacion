import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const claseEnlace = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? "bg-blue-700 text-white"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

export default function NavBar() {
  const { operador, cerrarSesion } = useAuth();
  const rolLegible = operador?.rol === "TECNICO" ? "Técnico" : "Vendedor";

  return (
    <nav className="border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <NavLink className="text-lg font-bold tracking-tight text-slate-900" to="/servicio-tecnico">
          Nov@ Computación
        </NavLink>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <NavLink className={claseEnlace} to="/servicio-tecnico">
            Servicio Técnico
          </NavLink>
          <NavLink className={claseEnlace} to="/ventas">
            Punto de Venta
          </NavLink>
          <NavLink className={claseEnlace} to="/productos">
            Productos
          </NavLink>
          <NavLink className={claseEnlace} to="/personal">
            Personal
          </NavLink>
          <NavLink className={claseEnlace} to="/gerencia">
            Gerencia
          </NavLink>
          {operador && (
            <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                title={`Operador en sesión: ${operador.nombreCompleto} (${operador.legajo} · ${rolLegible})`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span className="font-semibold text-slate-900">{operador.nombreCompleto}</span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-600">{operador.legajo}</span>
                <span className="text-slate-400">·</span>
                <span className="text-blue-700">{rolLegible}</span>
              </span>
              <button
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                type="button"
                onClick={cerrarSesion}
              >
                Cambiar usuario
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
