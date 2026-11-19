import { FormControl } from '@angular/forms';
import { entero, maxDecimales, nombreUsuario, sinEspacios, sinEspaciosEnBlanco, urlImagen } from './validators';

const err = (v: unknown, fn: Parameters<FormControl['setValidators']>[0]) => new FormControl(v, fn).errors;

describe('validadores propios', () => {
  it('sinEspaciosEnBlanco rechaza "   " y acepta texto', () => {
    expect(err('   ', sinEspaciosEnBlanco)).toEqual({ enBlanco: 'No puede contener solo espacios' });
    expect(err(' Nike ', sinEspaciosEnBlanco)).toBeNull();
  });

  it('entero rechaza 2.5 y acepta 3', () => {
    expect(err(2.5, entero)).toEqual({ entero: 'Debe ser un número entero' });
    expect(err(3, entero)).toBeNull();
  });

  it('maxDecimales(2) rechaza 10.999 y acepta 10.99', () => {
    expect(err(10.999, maxDecimales(2))).toEqual({ decimales: 'Máximo 2 decimales' });
    expect(err(10.99, maxDecimales(2))).toBeNull();
  });

  it('nombreUsuario rechaza espacios y caracteres especiales', () => {
    expect(err('ana demo', nombreUsuario)).not.toBeNull();
    expect(err('ana_demo.01', nombreUsuario)).toBeNull();
  });

  it('urlImagen acepta rutas del servidor y http(s)', () => {
    expect(err('/web/images/a.png', urlImagen)).toBeNull();
    expect(err('https://cdn.pe/a.png', urlImagen)).toBeNull();
    expect(err('imagen.png', urlImagen)).not.toBeNull();
  });

  it('sinEspacios rechaza contraseñas con espacios', () => {
    expect(err('mi clave', sinEspacios)).toEqual({ espacios: 'No puede contener espacios' });
  });
});
