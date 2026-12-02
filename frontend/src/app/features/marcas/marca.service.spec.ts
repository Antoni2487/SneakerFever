import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MarcaService } from './marca.service';

describe('MarcaService', () => {
  let service: MarcaService;
  let http: HttpTestingController;
  const cat = { id: 4, nombre: 'Nike', descripcion: null, estado: 1 };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MarcaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar hace GET /marcas/api/listar y devuelve data', () => {
    let res: unknown;
    service.listar().subscribe((r) => (res = r));
    const req = http.expectOne('/marcas/api/listar');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [cat] });
    expect(res).toEqual([cat]);
  });

  it('crear hace POST /marcas/api/crear con el cuerpo', () => {
    service.crear({ nombre: 'Nike', descripcion: null, imagen: null }).subscribe();
    const req = http.expectOne('/marcas/api/crear');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Nike', descripcion: null, imagen: null });
    req.flush({ success: true, data: cat });
  });

  it('actualizar, cambiarEstado y eliminar usan PUT/PUT/DELETE con el id', () => {
    service.actualizar(4, { nombre: 'X', descripcion: null, imagen: null }).subscribe();
    expect(http.expectOne('/marcas/api/actualizar/4').request.method).toBe('PUT');
    service.cambiarEstado(4).subscribe();
    expect(http.expectOne('/marcas/api/cambiar-estado/4').request.method).toBe('PUT');
    service.eliminar(4).subscribe();
    expect(http.expectOne('/marcas/api/eliminar/4').request.method).toBe('DELETE');
  });
});
