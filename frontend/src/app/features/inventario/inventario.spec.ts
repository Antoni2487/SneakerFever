import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MOTIVOS_POR_TIPO, restaStock, stockResultante } from '../../shared/models/inventario';
import { InventarioService } from './inventario.service';

describe('Reglas de inventario', () => {
  it('salidas y mermas restan; entradas y devoluciones suman', () => {
    expect(stockResultante(10, 'ENTRADA', 5)).toBe(15);
    expect(stockResultante(10, 'DEVOLUCION', 1)).toBe(11);
    expect(stockResultante(10, 'SALIDA', 4)).toBe(6);
    expect(restaStock('MERMA')).toBe(true);
  });

  it('cada tipo ofrece solo sus motivos', () => {
    expect(MOTIVOS_POR_TIPO.MERMA).toEqual(['MERMA']);
    expect(MOTIVOS_POR_TIPO.ENTRADA).toContain('COMPRA');
    expect(MOTIVOS_POR_TIPO.SALIDA).not.toContain('COMPRA');
  });
});

describe('InventarioService', () => {
  let service: InventarioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(InventarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa las rutas del kardex del backend', () => {
    service.ultimos().subscribe();
    expect(http.expectOne('/inventario/api/ultimos').request.method).toBe('GET');
    service.kardex(3).subscribe();
    expect(http.expectOne('/inventario/api/kardex/3').request.method).toBe('GET');
    service.registrar({ productoId: 3, tipoMovimiento: 'ENTRADA', motivo: 'COMPRA', cantidad: 5, observaciones: null }).subscribe();
    const req = http.expectOne('/inventario/api/registrar');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.tipoMovimiento).toBe('ENTRADA');
  });
});
