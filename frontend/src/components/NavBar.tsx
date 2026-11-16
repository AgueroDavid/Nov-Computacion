import { NavLink } from "react-router-dom";

const claseEnlace = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? "bg-blue-700 text-white"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

export default function NavBar() {
  return (
    <nav className="border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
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
        </div>
      </div>
    </nav>
  );
}
