/** Envoltura que devuelven todos los endpoints del backend (ApiResponses en Spring). */
export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message?: string;
  errors?: Record<string, string>;
  data?: T;
  [clave: string]: unknown;
}

/** Respuesta de los endpoints /api/pagina (common/Paginacion.java). */
export interface Pagina<T> {
  data: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
