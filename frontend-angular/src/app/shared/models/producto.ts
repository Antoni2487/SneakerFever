import { Categoria } from './categoria';

export type Genero = 'HOMBRE' | 'MUJER';

/** Marca (marca/MarcaResponse.java), solo los campos que usa el panel. */
export interface Marca {
  id: number;
  nombre: string;
  estado?: number;
}

/** Producto tal como lo devuelve producto/ProductoResponse.java. estado: 1 activo, 0 inactivo. */
export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
  imagenes: string[];
  precio: number;
  descuento: number | null;
  destacado: boolean | null;
  stock: number;
  stockMinimo: number;
  genero: Genero;
  category: Categoria | null;
  brand: Marca | null;
  estado: number;
}

/** Cuerpo de crear/actualizar (producto/ProductoRequest.java). */
export interface ProductoRequest {
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
  precio: number;
  descuento: number | null;
  destacado: boolean;
  stock: number;
  stockMinimo: number;
  genero: Genero;
  categoryId: number;
  brandId: number;
}

/** Precio final aplicando el descuento porcentual, redondeado a 2 decimales. */
export function precioFinal(p: Pick<Producto, 'precio' | 'descuento'>): number {
  const d = p.descuento ?? 0;
  return Math.round(p.precio * (1 - d / 100) * 100) / 100;
}
