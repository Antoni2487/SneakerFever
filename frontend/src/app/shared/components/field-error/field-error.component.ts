import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Muestra bajo un campo el primer error de validación, en español. */
@Component({
  selector: 'app-field-error',
  template: `
    @if (mensaje(); as texto) {
      <small class="field-error">{{ texto }}</small>
    }
  `,
  styleUrl: './field-error.component.scss',
})
export class FieldErrorComponent {
  readonly control = input.required<AbstractControl>();

  mensaje(): string | null {
    const c = this.control();
    if (!c.errors || !(c.touched || c.dirty)) return null;
    const e = c.errors;
    if (e['server']) return e['server'] as string;
    if (e['required']) return 'Este campo es obligatorio';
    if (e['minlength']) return `Mínimo ${e['minlength'].requiredLength} caracteres`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres`;
    if (e['min']) return `Debe ser mayor o igual a ${e['min'].min}`;
    if (e['max']) return `Debe ser menor o igual a ${e['max'].max}`;
    if (e['email']) return 'Ingresa un correo válido (ej. nombre@dominio.com)';
    if (e['pattern']) return 'Formato no válido';
    const propio = Object.values(e).find((v) => typeof v === 'string');
    return (propio as string | undefined) ?? 'Valor no válido';
  }
}
