import { FormGroup } from '@angular/forms';

/**
 * Pinta en cada campo los errores de validación que devolvió el backend
 * (`errors: { campo: mensaje }` de un 400). Claves sin control se ignoran.
 */
export function applyServerErrors(form: FormGroup, errors?: Record<string, string>): void {
  if (!errors) return;
  for (const [campo, mensaje] of Object.entries(errors)) {
    const control = form.get(campo);
    if (!control) continue;
    control.setErrors({ ...(control.errors ?? {}), server: mensaje });
    control.markAsTouched();
  }
}
