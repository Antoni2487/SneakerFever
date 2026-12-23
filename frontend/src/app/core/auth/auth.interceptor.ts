import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ApiError } from '../http/api-error';

const ES_AUTH = /^\/api\/auth\//;

function conToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

function es401(err: unknown): boolean {
  return (err instanceof ApiError || err instanceof HttpErrorResponse) && err.status === 401;
}

/**
 * Agrega el access token a cada petición. Si el servidor responde 401 (token
 * vencido), pide uno nuevo con el refresh token y reintenta una sola vez; si
 * tampoco hay refresh válido, cierra la sesión y lleva al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (ES_AUTH.test(req.url)) {
    return next(conToken(req, auth.accessToken()));
  }

  return next(conToken(req, auth.accessToken())).pipe(
    catchError((err: unknown) => {
      if (!es401(err)) return throwError(() => err);
      return auth.refresh().pipe(
        switchMap((token) => {
          if (!token) {
            auth.limpiarSesion();
            router.navigate(['/login']);
            return throwError(() => err);
          }
          return next(conToken(req, token));
        }),
      );
    }),
  );
};
