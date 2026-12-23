import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { Marca } from '../../../shared/models/marca';
import { MarcaService } from '../marca.service';
import { MarcaFormComponent } from './marca-form.component';

describe('MarcaFormComponent', () => {
  let fixture: ComponentFixture<MarcaFormComponent>;
  let comp: MarcaFormComponent;
  const servicio = { crear: vi.fn(), actualizar: vi.fn() };

  beforeEach(() => {
    servicio.crear.mockReset();
    servicio.actualizar.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: MarcaService, useValue: servicio }] });
    fixture = TestBed.createComponent(MarcaFormComponent);
    comp = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('nombre requerido, mínimo 2 y máximo 100; descripción máximo 500', () => {
    const { nombre, descripcion } = comp.form.controls;
    expect(nombre.hasError('required')).toBe(true);
    nombre.setValue('A');
    expect(nombre.hasError('minlength')).toBe(true);
    nombre.setValue('x'.repeat(101));
    expect(nombre.hasError('maxlength')).toBe(true);
    descripcion.setValue('x'.repeat(501));
    expect(descripcion.hasError('maxlength')).toBe(true);
    comp.form.controls.imagen.setValue('logo.png');
    expect(comp.form.controls.imagen.hasError('url')).toBe(true);
    comp.form.controls.imagen.setValue('https://cdn.test/nike.png');
    expect(comp.form.controls.imagen.valid).toBe(true);
  });

  it('formulario inválido no llama al servicio y muestra el mensaje', () => {
    comp.guardar();
    fixture.detectChanges();
    expect(servicio.crear).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Este campo es obligatorio');
  });

  it('doble clic en Guardar envía un solo POST', () => {
    const pendiente = new Subject<Marca>();
    servicio.crear.mockReturnValue(pendiente);
    comp.form.setValue({ nombre: 'Nike', descripcion: '', imagen: '' });
    comp.guardar();
    comp.guardar();
    expect(servicio.crear).toHaveBeenCalledTimes(1);
    expect(comp.saving()).toBe(true);
  });

  it('nombre duplicado (400 del servidor) se muestra bajo el campo', () => {
    servicio.crear.mockReturnValue(throwError(() => new ApiError('Ya existe una marca con ese nombre', 400)));
    comp.form.setValue({ nombre: 'Nike', descripcion: '', imagen: '' });
    comp.guardar();
    fixture.detectChanges();
    expect(comp.form.controls.nombre.errors?.['server']).toBe('Ya existe una marca con ese nombre');
    expect(fixture.nativeElement.textContent).toContain('Ya existe una marca con ese nombre');
  });

  it('errores de validación del servidor (errors.nombre) se pintan en el campo', () => {
    servicio.crear.mockReturnValue(
      throwError(() => new ApiError('Errores de validación', 400, { nombre: 'El nombre debe tener entre 2 y 100 caracteres' })),
    );
    comp.form.setValue({ nombre: 'Nike', descripcion: '', imagen: '' });
    comp.guardar();
    expect(comp.form.controls.nombre.errors?.['server']).toBe('El nombre debe tener entre 2 y 100 caracteres');
  });
});
