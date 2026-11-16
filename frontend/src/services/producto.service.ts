import axios from "axios";

const API_PRODUCTOS_URL = "http://localhost:3000/api/productos";

export interface ProductoDTO {
  codigoProducto: string;
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
  stock: number;
  activo: boolean;
}

export interface CrearProductoPayload {
  codigo: string;
  codigoBarras?: string;
  nombre: string;
  precioUnitario: number;
  stock: number;
}

export interface ActualizarProductoPayload {
  codigo?: string;
  codigoBarras?: string;
  nombre?: string;
  precioUnitario?: number;
}

export async function listarProductos(termino?: string): Promise<ProductoDTO[]> {
  const response = await axios.get<ProductoDTO[]>(API_PRODUCTOS_URL, {
    params: termino?.trim() ? { q: termino.trim() } : {},
  });
  return response.data;
}

export async function crearProducto(payload: CrearProductoPayload): Promise<ProductoDTO> {
  const response = await axios.post<ProductoDTO>(API_PRODUCTOS_URL, payload);
  return response.data;
}

export async function actualizarProducto(
  codigoActual: string,
  payload: ActualizarProductoPayload,
): Promise<ProductoDTO> {
  const response = await axios.put<ProductoDTO>(
    `${API_PRODUCTOS_URL}/${encodeURIComponent(codigoActual)}`,
    payload,
  );
  return response.data;
}

export async function ingresarStock(
  codigo: string,
  cantidad: number,
): Promise<ProductoDTO> {
  const response = await axios.patch<ProductoDTO>(
    `${API_PRODUCTOS_URL}/${encodeURIComponent(codigo)}/stock`,
    { cantidad },
  );
  return response.data;
}

export async function eliminarProducto(codigo: string): Promise<void> {
  await axios.delete(`${API_PRODUCTOS_URL}/${encodeURIComponent(codigo)}`);
}

export async function restaurarProducto(codigo: string): Promise<ProductoDTO> {
  const response = await axios.patch<ProductoDTO>(
    `${API_PRODUCTOS_URL}/${encodeURIComponent(codigo)}/restaurar`,
  );
  return response.data;
}
