import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { precioFinal } from '../../shared/models/producto';
import { ProductoService } from './producto.service';

describe('ProductoService', () => {
  let service: ProductoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProductoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pagina(1, 10, "nike") pide GET /productos/api/pagina?page=1&size=10&q=nike y arma la página', () => {
    let res: unknown;
    service.pagina(1, 10, ' nike ').subscribe((r) => (res = r));
    const req = http.expectOne('/productos/api/pagina?page=1&size=10&q=nike');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [], page: 1, size: 10, totalElements: 12, totalPages: 2 });
    expect(res).toEqual({ data: [], page: 1, size: 10, totalElements: 12, totalPages: 2 });
  });

  it('sin búsqueda no envía q', () => {
    service.pagina(0, 10).subscribe();
    http.expectOne('/productos/api/pagina?page=0&size=10').flush({ data: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
  });

  it('crear, actualizar, cambiar estado y eliminar usan POST/PUT/PUT/DELETE', () => {
    const req = { nombre: 'X', descripcion: null, imagen: null, precio: 10, descuento: null, destacado: false, stock: 1, stockMinimo: 1, genero: 'HOMBRE' as const, categoryId: 1, brandId: 1 };
    service.crear(req).subscribe();
    expect(http.expectOne('/productos/api/crear').request.method).toBe('POST');
    service.actualizar(5, req).subscribe();
    expect(http.expectOne('/productos/api/actualizar/5').request.method).toBe('PUT');
    service.cambiarEstado(5).subscribe();
    expect(http.expectOne('/productos/api/cambiar-estado/5').request.method).toBe('PUT');
    service.eliminar(5).subscribe();
    expect(http.expectOne('/productos/api/eliminar/5').request.method).toBe('DELETE');
  });

  it('precioFinal aplica el descuento porcentual', () => {
    expect(precioFinal({ precio: 100, descuento: 10 })).toBe(90);
    expect(precioFinal({ precio: 329.9, descuento: null })).toBe(329.9);
  });
});
