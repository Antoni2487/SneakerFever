/** Marca tal como la devuelve marca/MarcaResponse.java. estado: 1 activa, 0 inactiva. */
export interface Marca {
  id: number;
  nombre: string;
  descripcion?: string | null;
  imagen?: string | null;
  estado?: number;
}

/** Cuerpo de crear/actualizar (marca/MarcaRequest.java). */
export interface MarcaRequest {
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
}
