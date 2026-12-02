import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from '../http/error.interceptor';
import { usuarioCon } from './testing';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => backend.verify());

  it('agrega Authorization: Bearer cuando hay token', () => {
    auth.establecerSesion('tok', usuarioCon('VENTAS'));
    http.get('/ventas/api/listar').subscribe();
    expect(backend.expectOne('/ventas/api/listar').request.headers.get('Authorization')).toBe('Bearer tok');
  });

  it('no agrega Authorization sin token', () => {
    http.get('/api/public/algo').subscribe();
    expect(backend.expectOne('/api/public/algo').request.headers.has('Authorization')).toBe(false);
  });

  it('dos 401 simultáneos disparan un solo refresh y ambas peticiones se reintentan', async () => {
    auth.establecerSesion('viejo', usuarioCon('VENTAS'));
    const a = firstValueFrom(http.get<{ n: number }>('/ventas/api/a'));
    const b = firstValueFrom(http.get<{ n: number }>('/ventas/api/b'));

    backend.expectOne('/ventas/api/a').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/ventas/api/b').flush(null, { status: 401, statusText: 'Unauthorized' });

    const refresh = backend.match('/api/auth/refresh');
    expect(refresh.length).toBe(1);
    expect(refresh[0].request.withCredentials).toBe(true);
    refresh[0].flush({ success: true, accessToken: 'nuevo' });

    const ra = backend.expectOne('/ventas/api/a');
    const rb = backend.expectOne('/ventas/api/b');
    expect(ra.request.headers.get('Authorization')).toBe('Bearer nuevo');
    expect(rb.request.headers.get('Authorization')).toBe('Bearer nuevo');
    ra.flush({ n: 1 });
    rb.flush({ n: 2 });

    expect((await a).n).toBe(1);
    expect((await b).n).toBe(2);
  });

  it('si el refresh falla limpia la sesión y navega a /login', async () => {
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    auth.establecerSesion('viejo', usuarioCon('VENTAS'));

    const peticion = firstValueFrom(http.get('/ventas/api/a')).catch((e: unknown) => e);
    backend.expectOne('/ventas/api/a').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/auth/refresh').flush({ success: false }, { status: 401, statusText: 'Unauthorized' });

    const error = (await peticion) as { status: number };
    expect(error.status).toBe(401);
    expect(auth.usuario()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });

  it('un 401 del propio login no intenta refrescar', async () => {
    const peticion = firstValueFrom(auth.login('admin', 'mala')).catch((e: unknown) => e);
    backend
      .expectOne('/api/auth/login')
      .flush({ success: false, message: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });
    const error = (await peticion) as { message: string };
    backend.expectNone('/api/auth/refresh');
    expect(error.message).toBe('Credenciales inválidas');
  });
});
