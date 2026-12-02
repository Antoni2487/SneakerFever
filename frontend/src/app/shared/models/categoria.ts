/** Categoría tal como la devuelve categoria/CategoriaResponse.java. estado: 1 activa, 0 inactiva. */
export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  estado: number;
  fechaCreacion?: string | null;
  fechaActualizacion?: string | null;
}

/** Cuerpo de crear/actualizar (categoria/CategoriaRequest.java). */
export interface CategoriaRequest {
  nombre: string;
  descripcion: string | null;
}
