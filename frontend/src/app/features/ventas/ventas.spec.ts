import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ItemVenta,
  ProductoDisponible,
  agregarItem,
  cambiarCantidad,
  documentoValido,
  puedeEmitirFactura,
  totalVenta,
} from '../../shared/models/venta';
import { VentaService } from './venta.service';

const zapatilla: ProductoDisponible = { id: 1, nombre: 'Air', precio: 100, stock: 3, imagen: null, descuento: 10, codigo: 'PROD-00001' };

describe('Reglas de la venta', () => {
  it('agregar suma 1 al repetir el producto y no supera el stock', () => {
    let items: ItemVenta[] = [];
    for (let i = 0; i < 5; i++) items = agregarItem(items, zapatilla);
    expect(items.length).toBe(1);
    expect(items[0].cantidad).toBe(3);
  });

  it('cambiarCantidad limita entre 1 y el stock', () => {
    const items = agregarItem([], zapatilla);
    expect(cambiarCantidad(items, 1, 0)[0].cantidad).toBe(1);
    expect(cambiarCantidad(items, 1, 8)[0].cantidad).toBe(3);
  });

  it('total aplica descuento por línea y general: 100 x 2 con 10% = 180.00', () => {
    const items = cambiarCantidad(agregarItem([], zapatilla), 1, 2);
    expect(totalVenta(items)).toBe(180);
    expect(totalVenta(items, 50)).toBe(90);
  });

  it('factura solo con RUC de 11 dígitos; documento DNI u RUC', () => {
    expect(puedeEmitirFactura('12345678')).toBe(false);
    expect(puedeEmitirFactura('20123456789')).toBe(true);
    expect(documentoValido('1234567')).toBe(false);
    expect(documentoValido('12345678')).toBe(true);
  });
});

describe('VentaService', () => {
  let service: VentaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(VentaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pagina, obtener, crear y anular usan la URL y el método exactos', () => {
    service.pagina(0, 10, 'B001').subscribe();
    expect(http.expectOne('/ventas/api/pagina?page=0&size=10&q=B001').request.method).toBe('GET');
    service.obtener(7).subscribe();
    expect(http.expectOne('/ventas/api/7').request.method).toBe('GET');
    service.crear({ cliente_id: 1, documento: '12345678', tipo_comprobante: 'BOLETA', serie: 'B001', forma_pago: 'CONTADO', descuento_general: 0, observaciones: null, detalles: [] }).subscribe();
    const crear = http.expectOne('/ventas/api/crear');
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body.tipo_comprobante).toBe('BOLETA');
    service.anular(7).subscribe();
    expect(http.expectOne('/ventas/api/anular/7').request.method).toBe('PUT');
  });

  it('serieActiva devuelve la serie o null si no hay', () => {
    let serie: string | null | undefined;
    service.serieActiva('FACTURA').subscribe((s) => (serie = s));
    http.expectOne('/ventas/api/series/activas?tipo_comprobante=FACTURA').flush({ success: true, data: { serie: 'F001', numero_actual: 3 } });
    expect(serie).toBe('F001');
    service.serieActiva('NOTA_VENTA').subscribe((s) => (serie = s));
    http.expectOne('/ventas/api/series/activas?tipo_comprobante=NOTA_VENTA').flush({ success: false, message: 'No hay' });
    expect(serie).toBeNull();
  });
});
