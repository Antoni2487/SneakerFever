import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { FieldErrorComponent } from './field-error.component';

describe('FieldErrorComponent', () => {
  function render(control: FormControl) {
    const fixture = TestBed.createComponent(FieldErrorComponent);
    fixture.componentRef.setInput('control', control);
    fixture.detectChanges();
    return (fixture.nativeElement.textContent as string).trim();
  }

  it('no muestra nada si el control no fue tocado', () => {
    expect(render(new FormControl('', Validators.required))).toBe('');
  });

  it('traduce los errores de validación al español', () => {
    const tocado = (c: FormControl) => {
      c.markAsTouched();
      return c;
    };
    expect(render(tocado(new FormControl('', Validators.required)))).toBe('Este campo es obligatorio');
    expect(render(tocado(new FormControl('a', Validators.minLength(2))))).toBe('Mínimo 2 caracteres');
    expect(render(tocado(new FormControl('abcd', Validators.maxLength(3))))).toBe('Máximo 3 caracteres');
    expect(render(tocado(new FormControl(-1, Validators.min(0))))).toBe('Debe ser mayor o igual a 0');
    expect(render(tocado(new FormControl(101, Validators.max(100))))).toBe('Debe ser menor o igual a 100');
  });

  it('muestra el error devuelto por el servidor', () => {
    const c = new FormControl('x');
    c.setErrors({ server: 'Ya existe' });
    c.markAsTouched();
    expect(render(c)).toBe('Ya existe');
  });
});
