import { FormControl, FormGroup } from '@angular/forms';
import { applyServerErrors } from './server-errors';

describe('applyServerErrors', () => {
  it('marca el control con el error del servidor y lo deja tocado', () => {
    const form = new FormGroup({ nombre: new FormControl('Zapatillas'), descripcion: new FormControl('') });
    applyServerErrors(form, { nombre: 'Ya existe una categoría con ese nombre' });

    expect(form.controls.nombre.errors).toEqual({ server: 'Ya existe una categoría con ese nombre' });
    expect(form.controls.nombre.touched).toBe(true);
    expect(form.controls.descripcion.errors).toBeNull();
  });

  it('ignora claves que no son controles del formulario y errores ausentes', () => {
    const form = new FormGroup({ nombre: new FormControl('') });
    expect(() => applyServerErrors(form, { inexistente: 'x' })).not.toThrow();
    expect(() => applyServerErrors(form, undefined)).not.toThrow();
    expect(form.controls.nombre.errors).toBeNull();
  });
});
