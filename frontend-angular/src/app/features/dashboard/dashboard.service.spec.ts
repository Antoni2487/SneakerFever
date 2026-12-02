import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DashboardService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('tendencia y más vendidos envían sus parámetros', () => {
    let dias: unknown;
    service.tendencia(7).subscribe((d) => (dias = d));
    http.expectOne('/admin/api/ventas-tendencia?dias=7').flush({ success: true, data: [{ fecha: '2026-12-01', total: 50, cantidad_ventas: 1 }] });
    expect(dias).toEqual([{ fecha: '2026-12-01', total: 50, cantidad_ventas: 1 }]);
    service.masVendidos(5).subscribe();
    http.expectOne('/admin/api/productos-mas-vendidos?limite=5').flush({ success: true, data: [] });
  });

  it('un 200 con success=false se convierte en error con el mensaje del servidor', () => {
    let mensaje = '';
    service.resumen().subscribe({ error: (e: Error) => (mensaje = e.message) });
    http.expectOne('/admin/api/resumen').flush({ success: false, message: 'Error al obtener el resumen' });
    expect(mensaje).toBe('Error al obtener el resumen');
  });
});
