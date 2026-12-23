import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { errorInterceptor } from './error.interceptor';
import { ApiError } from './api-error';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function capturar(responder: (req: ReturnType<HttpTestingController['expectOne']>) => void): Promise<ApiError> {
    const promesa = firstValueFrom(http.get('/x/api/algo')).then(
      () => {
        throw new Error('se esperaba un error');
      },
      (e: unknown) => e as ApiError,
    );
    responder(backend.expectOne('/x/api/algo'));
    const error = await promesa;
    expect(error).toBeInstanceOf(ApiError);
    return error;
  }

  it('status 0 (backend caído) da un mensaje de conexión', async () => {
    const e = await capturar((r) => r.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' }));
    expect(e.status).toBe(0);
    expect(e.message).toBe('No se pudo conectar con el servidor. Verifica que el backend esté levantado.');
  });

  it('400 con errores de campo conserva message y errors del backend', async () => {
    const e = await capturar((r) =>
      r.flush(
        { success: false, message: 'Datos inválidos', errors: { nombre: 'Ya existe' } },
        { status: 400, statusText: 'Bad Request' },
      ),
    );
    expect(e.status).toBe(400);
    expect(e.message).toBe('Datos inválidos');
    expect(e.errors?.['nombre']).toBe('Ya existe');
  });

  it('502 sin JSON avisa que el backend no responde', async () => {
    const e = await capturar((r) => r.flush('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' }));
    expect(e.message).toBe('El backend no responde (502). ¿Está levantado?');
  });

  it('403 sin message usa el texto de permisos', async () => {
    const e = await capturar((r) => r.flush(null, { status: 403, statusText: 'Forbidden' }));
    expect(e.message).toBe('No tienes permiso para realizar esta acción');
  });

  it('500 sin JSON (proxy sin backend) avisa que el backend no responde', async () => {
    const e = await capturar((r) => r.flush('', { status: 500, statusText: 'Internal Server Error' }));
    expect(e.message).toBe('El backend no responde (500). ¿Está levantado?');
  });

  it("500 con 'No message available' usa el texto por código", async () => {
    const e = await capturar((r) =>
      r.flush({ message: 'No message available' }, { status: 500, statusText: 'Server Error' }),
    );
    expect(e.message).toBe('Error interno del servidor (500)');
  });

  it('200 con success:false se trata como error', async () => {
    const e = await capturar((r) => r.flush({ success: false, message: 'X' }));
    expect(e.status).toBe(200);
    expect(e.message).toBe('X');
  });

  it('200 con success:true pasa sin cambios', async () => {
    const promesa = firstValueFrom(http.get<{ success: boolean; data: number }>('/x/api/algo'));
    backend.expectOne('/x/api/algo').flush({ success: true, data: 7 });
    expect((await promesa).data).toBe(7);
  });
});
