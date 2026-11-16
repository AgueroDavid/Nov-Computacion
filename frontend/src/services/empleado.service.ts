import axios from "axios";

const API_EMPLEADOS_URL = "http://localhost:3000/api/empleados";

export type RolEmpleadoDTO = "VENDEDOR" | "TECNICO";

export interface EmpleadoDTO {
  idEmpleado: number;
  legajo: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  rol: RolEmpleadoDTO;
  activo: boolean;
}

export interface CrearEmpleadoPayload {
  nombre: string;
  apellido: string;
  rol: RolEmpleadoDTO;
}

export interface ActualizarEmpleadoPayload {
  nombre?: string;
  apellido?: string;
  rol?: RolEmpleadoDTO;
}

export async function listarEmpleados(): Promise<EmpleadoDTO[]> {
  const response = await axios.get<EmpleadoDTO[]>(API_EMPLEADOS_URL);
  return response.data;
}

export async function crearEmpleado(
  payload: CrearEmpleadoPayload,
): Promise<EmpleadoDTO> {
  const response = await axios.post<EmpleadoDTO>(API_EMPLEADOS_URL, payload);
  return response.data;
}

export async function actualizarEmpleado(
  id: number,
  payload: ActualizarEmpleadoPayload,
): Promise<EmpleadoDTO> {
  const response = await axios.put<EmpleadoDTO>(
    `${API_EMPLEADOS_URL}/${id}`,
    payload,
  );
  return response.data;
}

export async function eliminarEmpleado(id: number): Promise<void> {
  await axios.delete(`${API_EMPLEADOS_URL}/${id}`);
}
