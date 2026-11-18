import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** El login solo para quien no tiene sesión; si ya la tiene, lo lleva a su inicio. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.usuario() ? inject(Router).createUrlTree([auth.rutaInicial()]) : true;
};
