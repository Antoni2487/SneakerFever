import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Exige el permiso declarado en `data.permiso` de la ruta (mismo código que
 * usa @PreAuthorize en el backend). Es solo UX: el backend responde 403 igual.
 */
export const permisoGuard: CanActivateFn = (route) => {
  const permiso = route.data['permiso'] as string | undefined;
  if (!permiso || inject(AuthService).tienePermiso(permiso)) return true;
  return inject(Router).createUrlTree(['/403']);
};
