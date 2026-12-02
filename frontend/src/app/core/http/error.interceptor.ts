import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { ApiError, mensajePorEstado } from './api-error';
import { ApiEnvelope } from './api.types';

function esEnvoltura(body: unknown): body is ApiEnvelope {
  return typeof body === 'object' && body !== null;
}

/** Usa el mensaje del backend si es útil; si no, uno según el código HTTP. */
function aApiError(status: number, body: unknown): ApiError {
  if (status === 0) return new ApiError(mensajePorEstado(0), 0);
  if (!esEnvoltura(body)) {
    // Un 5xx sin JSON no lo generó Spring (siempre responde JSON): es el proxy
    // de desarrollo o nginx avisando que no alcanzó al backend.
    if (status >= 500) return new ApiError(`El backend no responde (${status}). ¿Está levantado?`, status);
    return new ApiError(mensajePorEstado(status), status);
  }
  const mensaje =
    typeof body.message === 'string' && body.message !== '' && body.message !== 'No message available'
      ? body.message
      : mensajePorEstado(status);
  return new ApiError(mensaje, status, body.errors);
}

/**
 * Convierte toda falla HTTP (red, 4xx, 5xx) y toda respuesta 200 con
 * `success: false` en un ApiError, para que los componentes manejen un único tipo.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    map((event) => {
      if (event instanceof HttpResponse && esEnvoltura(event.body) && event.body.success === false) {
        throw aApiError(event.status, event.body);
      }
      return event;
    }),
    catchError((err: unknown) => {
      if (err instanceof ApiError) return throwError(() => err);
      if (err instanceof HttpErrorResponse) return throwError(() => aApiError(err.status, err.error));
      return throwError(() => err);
    }),
  );
