import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { Producto } from '../../../shared/models/producto';
import { ProductoService } from '../producto.service';
import { ProductoFormComponent } from './producto-form.component';

describe('ProductoFormComponent', () => {
  let fixture: ComponentFixture<ProductoFormComponent>;
  let comp: ProductoFormComponent;
  const servicio = { crear: vi.fn(), actualizar: vi.fn() };

  const validos = {
    nombre: 'Nike Air Max 90', descripcion: '', imagen: '', precio: 549.9, descuento: 10,
    stock: 5, stockMinimo: 2, genero: 'HOMBRE' as const, categoryId: 1, brandId: 1, destacado: false,
  };

  beforeEach(() => {
    servicio.crear.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: ProductoService, useValue: servicio }] });
    fixture = TestBed.createComponent(ProductoFormComponent);
    comp = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('valida precio > 0, descuento 0–100, stock ≥ 0 y campos obligatorios', () => {
    const c = comp.form.controls;
    expect(c.genero.hasError('required')).toBe(true);
    expect(c.categoryId.hasError('required')).toBe(true);
    expect(c.brandId.hasError('required')).toBe(true);
    c.precio.setValue(0);
    expect(c.precio.hasError('min')).toBe(true);
    c.descuento.setValue(101);
    expect(c.descuento.hasError('max')).toBe(true);
    c.stock.setValue(-1);
    expect(c.stock.hasError('min')).toBe(true);
    c.nombre.setValue('A');
    expect(c.nombre.hasError('minlength')).toBe(true);
  });

  it('envía el request con tipos numéricos y un solo POST ante doble clic', () => {
    const pendiente = new Subject<Producto>();
    servicio.crear.mockReturnValue(pendiente);
    comp.form.setValue(validos);
    comp.guardar();
    comp.guardar();
    expect(servicio.crear).toHaveBeenCalledTimes(1);
    expect(servicio.crear.mock.calls[0][0]).toMatchObject({ precio: 549.9, descuento: 10, categoryId: 1, brandId: 1, descripcion: null });
  });

  it('errores de validación del servidor se muestran en su campo', () => {
    servicio.crear.mockReturnValue(throwError(() => new ApiError('Errores de validación', 400, { precio: 'El precio debe ser mayor a 0' })));
    comp.form.setValue(validos);
    comp.guardar();
    expect(comp.form.controls.precio.errors?.['server']).toBe('El precio debe ser mayor a 0');
  });
});
