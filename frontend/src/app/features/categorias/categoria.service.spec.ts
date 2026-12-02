import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CategoriaService } from './categoria.service';

describe('CategoriaService', () => {
  let service: CategoriaService;
  let http: HttpTestingController;
  const cat = { id: 4, nombre: 'Zapatillas', descripcion: null, estado: 1 };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CategoriaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar hace GET /categorias/api/listar y devuelve data', () => {
    let res: unknown;
    service.listar().subscribe((r) => (res = r));
    const req = http.expectOne('/categorias/api/listar');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [cat] });
    expect(res).toEqual([cat]);
  });

  it('crear hace POST /categorias/api/crear con el cuerpo', () => {
    service.crear({ nombre: 'Zapatillas', descripcion: null }).subscribe();
    const req = http.expectOne('/categorias/api/crear');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Zapatillas', descripcion: null });
    req.flush({ success: true, data: cat });
  });

  it('actualizar, cambiarEstado y eliminar usan PUT/PUT/DELETE con el id', () => {
    service.actualizar(4, { nombre: 'X', descripcion: null }).subscribe();
    expect(http.expectOne('/categorias/api/actualizar/4').request.method).toBe('PUT');
    service.cambiarEstado(4).subscribe();
    expect(http.expectOne('/categorias/api/cambiar-estado/4').request.method).toBe('PUT');
    service.eliminar(4).subscribe();
    expect(http.expectOne('/categorias/api/eliminar/4').request.method).toBe('DELETE');
  });
});
