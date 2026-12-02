import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginComponent, destinoTrasLogin } from './login.component';
import { authInterceptor } from '../../../core/auth/auth.interceptor';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { usuarioCon } from '../../../core/auth/testing';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let backend: HttpTestingController;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  const el = () => fixture.nativeElement as HTMLElement;
  const escribir = (id: string, valor: string) => {
    const input = el().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  };
  const enviar = async () => {
    el().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  };

  it('con campos vacíos no llama al backend y muestra los obligatorios', async () => {
    await enviar();
    backend.expectNone('/api/auth/login');
    expect(el().querySelectorAll('.field-error').length).toBe(2);
    expect(el().textContent).toContain('Este campo es obligatorio');
  });

  it('credenciales inválidas muestran el mensaje del servidor', async () => {
    escribir('usuario', 'admin');
    escribir('clave', 'mala');
    await enviar();
    backend
      .expectOne('/api/auth/login')
      .flush({ success: false, message: 'Usuario o contraseña incorrectos' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el().querySelector('.alert-error')?.textContent).toContain('Usuario o contraseña incorrectos');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('login correcto navega a la primera opción permitida', async () => {
    escribir('usuario', 'admin');
    escribir('clave', 'admin123');
    await enviar();
    backend.expectOne('/api/auth/login').flush({ success: true, accessToken: 't', usuario: usuarioCon('CATEGORIAS') });
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith('/categorias');
  });

  it('login correcto respeta ?redirect=', async () => {
    fixture.componentRef.setInput('redirect', '/productos');
    escribir('usuario', 'admin');
    escribir('clave', 'admin123');
    await enviar();
    backend.expectOne('/api/auth/login').flush({ success: true, accessToken: 't', usuario: usuarioCon('PRODUCTOS') });
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith('/productos');
  });
});

describe('destinoTrasLogin', () => {
  it('vuelve a la ruta pedida antes del login', () => {
    expect(destinoTrasLogin('/ventas', '/dashboard')).toBe('/ventas');
  });

  it('ignora /403, /login, vacío y URLs externas, y usa la ruta inicial', () => {
    expect(destinoTrasLogin('/403', '/dashboard')).toBe('/dashboard');
    expect(destinoTrasLogin('/login?redirect=%2F', '/dashboard')).toBe('/dashboard');
    expect(destinoTrasLogin(undefined, '/dashboard')).toBe('/dashboard');
    expect(destinoTrasLogin('//evil.com', '/dashboard')).toBe('/dashboard');
  });
});
