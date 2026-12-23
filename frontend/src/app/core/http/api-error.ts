/**
 * Error uniforme que reciben los componentes, sin importar si falló la red,
 * el servidor o una validación. `errors` trae los mensajes por campo (400).
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Verifica que el backend esté levantado.';

/** Mensaje cuando la respuesta no trae uno propio: dice al menos qué código respondió. */
export function mensajePorEstado(status: number): string {
  if (status === 0) return MENSAJE_SIN_CONEXION;
  if (status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (status === 403) return 'No tienes permiso para realizar esta acción';
  if (status === 404) return 'El recurso solicitado no existe (404)';
  if (status === 405) return 'El servidor no acepta esta operación en esa ruta (405)';
  if (status === 502 || status === 503 || status === 504) return `El backend no responde (${status}). ¿Está levantado?`;
  if (status >= 500) return `Error interno del servidor (${status})`;
  return `Respuesta inesperada del servidor (${status})`;
}
