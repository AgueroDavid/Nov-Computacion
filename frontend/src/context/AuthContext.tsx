import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { listarEmpleados, type EmpleadoDTO } from "../services/empleado.service";

const STORAGE_KEY_OPERADOR = "nova_computacion_operador_sesion";

interface AuthContextValue {
  operador: EmpleadoDTO | null;
  iniciarSesionPorLegajo: (legajoIngresado: string) => Promise<EmpleadoDTO>;
  cerrarSesion: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizarLegajo(valor: string): string {
  return valor.trim().replace(/\s+/g, "").toUpperCase();
}

function leerOperadorGuardado(): EmpleadoDTO | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY_OPERADOR);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EmpleadoDTO>;
    if (
      typeof parsed.idEmpleado === "number" &&
      typeof parsed.legajo === "string" &&
      typeof parsed.nombreCompleto === "string" &&
      (parsed.rol === "VENDEDOR" || parsed.rol === "TECNICO")
    ) {
      return {
        idEmpleado: parsed.idEmpleado,
        legajo: parsed.legajo,
        nombre: typeof parsed.nombre === "string" ? parsed.nombre : "",
        apellido: typeof parsed.apellido === "string" ? parsed.apellido : "",
        nombreCompleto: parsed.nombreCompleto,
        rol: parsed.rol,
        activo: parsed.activo ?? true,
      };
    }
  } catch {
    window.sessionStorage.removeItem(STORAGE_KEY_OPERADOR);
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [operador, setOperador] = useState<EmpleadoDTO | null>(() => leerOperadorGuardado());

  const operadorId = operador?.idEmpleado ?? null;

  useEffect(() => {
    if (operadorId === null) return;
    let activo = true;
    listarEmpleados()
      .then((empleados) => {
        if (!activo) return;
        const vigente = empleados.find(
          (empleado) => empleado.idEmpleado === operadorId && empleado.activo !== false,
        );
        if (!vigente) {
          window.sessionStorage.removeItem(STORAGE_KEY_OPERADOR);
          setOperador(null);
          return;
        }
        setOperador((actual) => {
          if (
            actual &&
            actual.nombreCompleto === vigente.nombreCompleto &&
            actual.rol === vigente.rol &&
            actual.legajo === vigente.legajo
          ) {
            return actual;
          }
          window.sessionStorage.setItem(STORAGE_KEY_OPERADOR, JSON.stringify(vigente));
          return vigente;
        });
      })
      .catch(() => {
        // Si el backend no responde momentáneamente, se conserva la sesión actual.
      });

    return () => {
      activo = false;
    };
  }, [operadorId]);

  const iniciarSesionPorLegajo = useCallback(async (legajoIngresado: string): Promise<EmpleadoDTO> => {
    const legajoBuscado = normalizarLegajo(legajoIngresado);
    if (!legajoBuscado) {
      throw new Error("Ingresá un número de legajo para continuar.");
    }

    const empleados = await listarEmpleados();
    const encontrado = empleados.find(
      (empleado) =>
        empleado.activo !== false && normalizarLegajo(empleado.legajo) === legajoBuscado,
    );

    if (!encontrado) {
      throw new Error(
        `No se encontró un empleado activo con el legajo "${legajoIngresado.trim()}". Verificá el legajo e intentá nuevamente.`,
      );
    }

    window.sessionStorage.setItem(STORAGE_KEY_OPERADOR, JSON.stringify(encontrado));
    setOperador(encontrado);
    return encontrado;
  }, []);

  const cerrarSesion = useCallback(() => {
    window.sessionStorage.removeItem(STORAGE_KEY_OPERADOR);
    setOperador(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      operador,
      iniciarSesionPorLegajo,
      cerrarSesion,
    }),
    [operador, iniciarSesionPorLegajo, cerrarSesion],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }
  return ctx;
}
