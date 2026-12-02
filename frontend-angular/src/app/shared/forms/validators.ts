import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validadores propios del panel. Cada uno devuelve el mensaje en español como
 * valor del error, y FieldErrorComponent lo muestra tal cual.
 */
const vacio = (v: unknown) => v === null || v === undefined || v === '';

/** Rechaza textos formados solo por espacios ("   " pasaría Validators.required). */
export const sinEspaciosEnBlanco: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  typeof c.value === 'string' && c.value.length > 0 && c.value.trim().length === 0
    ? { enBlanco: 'No puede contener solo espacios' }
    : null;

/** Solo números enteros (stock, cantidades). */
export const entero: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || Number.isInteger(Number(c.value)) ? null : { entero: 'Debe ser un número entero' };

/** Como máximo `n` decimales (montos en soles, porcentajes). */
export function maxDecimales(n: number): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    if (vacio(c.value)) return null;
    const partes = String(c.value).split('.');
    return partes.length > 1 && partes[1].length > n ? { decimales: `Máximo ${n} decimales` } : null;
  };
}

/** Nombre de usuario: letras, números, punto, guion y guion bajo, sin espacios. */
export const nombreUsuario: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || /^[A-Za-z0-9._-]+$/.test(c.value)
    ? null
    : { usuario: 'Solo letras, números, punto, guion y guion bajo (sin espacios)' };

/** Imagen: ruta del servidor (/web/images/...) o URL http(s). */
export const urlImagen: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || /^(\/|https?:\/\/)\S+$/.test(String(c.value).trim())
    ? null
    : { url: 'Debe ser una ruta que empiece con / o una URL http(s)' };

/** Contraseña sin espacios. */
export const sinEspacios: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || !/\s/.test(c.value) ? null : { espacios: 'No puede contener espacios' };

/** DNI (8 dígitos) o RUC (11 dígitos), igual que ClienteRequest.java. */
export const documentoIdentidad: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || /^(\d{8}|\d{11})$/.test(String(c.value).trim())
    ? null
    : { documento: 'Debe ser un DNI (8 dígitos) o RUC (11 dígitos)' };

/** Teléfono peruano de 9 dígitos. */
export const telefono: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  vacio(c.value) || /^\d{9}$/.test(String(c.value).trim()) ? null : { telefono: 'El teléfono debe tener 9 dígitos' };
