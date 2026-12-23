import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo usuarios autenticados; si no, al login recordando a dónde querían ir. */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).usuario()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { redirect: state.url } });
};
