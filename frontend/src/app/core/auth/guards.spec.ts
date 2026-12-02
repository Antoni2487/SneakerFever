import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';
import { permisoGuard } from './permiso.guard';
import { usuarioCon } from './testing';

describe('guards', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  const ruta = (data: Record<string, unknown> = {}) => ({ data }) as unknown as ActivatedRouteSnapshot;
  const estado = (url: string) => ({ url }) as RouterStateSnapshot;

  it('authGuard sin sesión redirige a /login con redirect', () => {
    const r = TestBed.runInInjectionContext(() => authGuard(ruta(), estado('/ventas')));
    expect(router.serializeUrl(r as UrlTree)).toBe('/login?redirect=%2Fventas');
  });

  it('authGuard con sesión deja pasar', () => {
    auth.establecerSesion('tok', usuarioCon('VENTAS'));
    expect(TestBed.runInInjectionContext(() => authGuard(ruta(), estado('/ventas')))).toBe(true);
  });

  it('permisoGuard sin el permiso de la ruta manda a /403', () => {
    auth.establecerSesion('tok', usuarioCon('PRODUCTOS'));
    const r = TestBed.runInInjectionContext(() => permisoGuard(ruta({ permiso: 'VENTAS' }), estado('/ventas')));
    expect(router.serializeUrl(r as UrlTree)).toBe('/403');
  });

  it('permisoGuard con el permiso deja pasar', () => {
    auth.establecerSesion('tok', usuarioCon('VENTAS'));
    expect(TestBed.runInInjectionContext(() => permisoGuard(ruta({ permiso: 'VENTAS' }), estado('/ventas')))).toBe(
      true,
    );
  });
});
