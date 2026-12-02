/** Cliente tal como lo devuelve cliente/ClienteResponse.java. estado: 1 activo, 0 inactivo. */
export interface Cliente {
  id: number;
  nombre: string;
  documento: string;
  telefono: string;
  correo: string | null;
  estado: number;
  fechaCreacion?: string | null;
}

/** Cuerpo de crear/actualizar (cliente/ClienteRequest.java). */
export interface ClienteRequest {
  nombre: string;
  documento: string;
  telefono: string;
  correo: string | null;
}
