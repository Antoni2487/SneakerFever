import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from '../http/error.interceptor';
import { usuarioCon } from './testing';

describe('AuthService', () => {
  let auth: AuthService;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('login envía credenciales con cookies y guarda token y usuario', async () => {
    const promesa = firstValueFrom(auth.login('admin', 'admin123'));
    const req = backend.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ usuario: 'admin', clave: 'admin123' });
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, accessToken: 'tok', usuario: usuarioCon('VENTAS') });

    const usuario = await promesa;
    expect(usuario.usuario).toBe('admin');
    expect(auth.accessToken()).toBe('tok');
    expect(auth.usuario()?.usuario).toBe('admin');
  });

  it('bootstrap con refresh válido carga el usuario desde /me', async () => {
    const promesa = auth.bootstrap();
    backend.expectOne('/api/auth/refresh').flush({ success: true, accessToken: 'tok' });
    await Promise.resolve();
    const me = backend.expectOne('/api/auth/me');
    expect(me.request.headers.get('Authorization')).toBe('Bearer tok');
    me.flush({ success: true, usuario: usuarioCon('CATEGORIAS') });
    await promesa;
    expect(auth.usuario()?.perfil?.opciones[0].permiso).toBe('CATEGORIAS');
  });

  it('bootstrap sin refresh válido deja la sesión vacía y no llama a /me', async () => {
    const promesa = auth.bootstrap();
    backend.expectOne('/api/auth/refresh').flush({ success: false }, { status: 401, statusText: 'Unauthorized' });
    await promesa;
    backend.expectNone('/api/auth/me');
    expect(auth.usuario()).toBeNull();
    expect(auth.accessToken()).toBeNull();
  });

  it('logout envía el Bearer y limpia la sesión aunque el servidor falle', async () => {
    auth.establecerSesion('tok', usuarioCon('VENTAS'));
    const promesa = firstValueFrom(auth.logout());
    const req = backend.expectOne('/api/auth/logout');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok');
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 500, statusText: 'Error' });
    await promesa;
    expect(auth.usuario()).toBeNull();
    expect(auth.accessToken()).toBeNull();
  });

  it('tienePermiso, opcionesMenu y rutaInicial leen las opciones del perfil', () => {
    auth.establecerSesion('tok', usuarioCon('PERSONALIZACION', 'CATEGORIAS', 'VENTAS'));
    expect(auth.tienePermiso('VENTAS')).toBe(true);
    expect(auth.tienePermiso('USUARIOS')).toBe(false);
    // PERSONALIZACION no está migrado a Angular: no aparece en el menú.
    expect(auth.opcionesMenu().map((o) => o.ruta)).toEqual(['/categorias', '/ventas']);
    expect(auth.rutaInicial()).toBe('/categorias');
  });

  it('rutaInicial sin opciones implementadas va a /403', () => {
    auth.establecerSesion('tok', usuarioCon('PERSONALIZACION'));
    expect(auth.rutaInicial()).toBe('/403');
  });
});
