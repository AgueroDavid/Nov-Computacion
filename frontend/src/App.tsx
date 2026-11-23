import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import PantallaAcceso from "./components/PantallaAcceso";
import { AuthProvider, useAuth } from "./context/AuthContext";
import DashboardGerencia from "./pages/DashboardGerencia";
import GestionEmpleados from "./pages/GestionEmpleados";
import GestionProductos from "./pages/GestionProductos";
import PuntoVenta from "./pages/PuntoVenta";
import ServicioTecnico from "./pages/ServicioTecnico";

function ContenidoAplicacion() {
  const { operador } = useAuth();

  if (!operador) {
    return <PantallaAcceso />;
  }

  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<Navigate to="/servicio-tecnico" replace />} />
        <Route path="/servicio-tecnico" element={<ServicioTecnico />} />
        <Route path="/ventas" element={<PuntoVenta />} />
        <Route path="/productos" element={<GestionProductos />} />
        <Route path="/personal" element={<GestionEmpleados />} />
        <Route path="/gerencia" element={<DashboardGerencia />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <ContenidoAplicacion />
    </AuthProvider>
  );
}

export default App;
