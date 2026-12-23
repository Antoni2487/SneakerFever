/** Movimiento del kardex (inventario/MovimientoInventarioResponse.java). */
export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'DEVOLUCION' | 'MERMA';
export type MotivoMovimiento =
  | 'COMPRA'
  | 'VENTA'
  | 'AJUSTE_FISICO'
  | 'MERMA'
  | 'DEVOLUCION_CLIENTE'
  | 'AJUSTE_POSITIVO'
  | 'AJUSTE_NEGATIVO';

export interface Movimiento {
  id: number;
  productoId: number;
  productoNombre: string;
  tipoMovimiento: TipoMovimiento;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: MotivoMovimiento;
  referenciaTipo?: string | null;
  observaciones: string | null;
  usuarioNombre: string | null;
  fechaMovimiento: string;
}

/** Cuerpo de POST /inventario/api/registrar (RegistrarMovimientoRequest.java). */
export interface RegistrarMovimientoRequest {
  productoId: number;
  tipoMovimiento: TipoMovimiento;
  cantidad: number;
  motivo: MotivoMovimiento;
  observaciones: string | null;
}

export const TIPOS: { valor: TipoMovimiento; etiqueta: string }[] = [
  { valor: 'ENTRADA', etiqueta: 'Entrada' },
  { valor: 'SALIDA', etiqueta: 'Salida' },
  { valor: 'DEVOLUCION', etiqueta: 'Devolución' },
  { valor: 'MERMA', etiqueta: 'Merma' },
];

export const MOTIVOS: Record<MotivoMovimiento, string> = {
  COMPRA: 'Compra de mercadería',
  VENTA: 'Venta al cliente',
  AJUSTE_FISICO: 'Ajuste por inventario físico',
  MERMA: 'Producto vencido o dañado',
  DEVOLUCION_CLIENTE: 'Devolución de cliente',
  AJUSTE_POSITIVO: 'Corrección positiva',
  AJUSTE_NEGATIVO: 'Corrección negativa',
};

/** Motivos que tienen sentido para cada tipo de movimiento manual. */
export const MOTIVOS_POR_TIPO: Record<TipoMovimiento, MotivoMovimiento[]> = {
  ENTRADA: ['COMPRA', 'AJUSTE_POSITIVO', 'AJUSTE_FISICO'],
  SALIDA: ['AJUSTE_NEGATIVO', 'AJUSTE_FISICO'],
  DEVOLUCION: ['DEVOLUCION_CLIENTE'],
  MERMA: ['MERMA'],
};

/** Las salidas y mermas restan stock; entradas y devoluciones suman. */
export function restaStock(tipo: TipoMovimiento): boolean {
  return tipo === 'SALIDA' || tipo === 'MERMA';
}

/** Stock que quedará tras el movimiento. */
export function stockResultante(stock: number, tipo: TipoMovimiento, cantidad: number): number {
  return restaStock(tipo) ? stock - cantidad : stock + cantidad;
}
