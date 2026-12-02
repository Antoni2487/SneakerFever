import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FormControl } from '@angular/forms';
import { documentoIdentidad, telefono } from '../../shared/forms/validators';
import { ClienteService } from './cliente.service';

describe('Validadores de cliente', () => {
  const err = (v: string, fn: typeof telefono) => fn(new FormControl(v));

  it('documento acepta DNI de 8 y RUC de 11 dígitos', () => {
    expect(err('12345678', documentoIdentidad)).toBeNull();
    expect(err('20123456789', documentoIdentidad)).toBeNull();
    expect(err('1234567890', documentoIdentidad)).toEqual({ documento: 'Debe ser un DNI (8 dígitos) o RUC (11 dígitos)' });
  });

  it('teléfono exige 9 dígitos', () => {
    expect(err('987654321', telefono)).toBeNull();
    expect(err('98765', telefono)).toEqual({ telefono: 'El teléfono debe tener 9 dígitos' });
  });
});

describe('ClienteService', () => {
  let service: ClienteService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ClienteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa GET/POST/PUT/PUT/DELETE en las rutas del backend', () => {
    const req = { nombre: 'Ana', documento: '12345678', telefono: '987654321', correo: null };
    service.pagina(0, 10, 'ana').subscribe();
    expect(http.expectOne('/clientes/api/pagina?page=0&size=10&q=ana').request.method).toBe('GET');
    service.crear(req).subscribe();
    expect(http.expectOne('/clientes/api/crear').request.method).toBe('POST');
    service.actualizar(3, req).subscribe();
    expect(http.expectOne('/clientes/api/actualizar/3').request.method).toBe('PUT');
    service.cambiarEstado(3).subscribe();
    expect(http.expectOne('/clientes/api/cambiar-estado/3').request.method).toBe('PUT');
    service.eliminar(3).subscribe();
    expect(http.expectOne('/clientes/api/eliminar/3').request.method).toBe('DELETE');
  });
});
