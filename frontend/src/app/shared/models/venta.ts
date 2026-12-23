/**
 * Venta tal como la devuelve venta/VentaResponse.java.
 * Ojo: este dominio del backend usa snake_case en el JSON.
 */
export type EstadoVenta = 'PENDIENTE' | 'PAGADA' | 'ANULADA';
export type TipoComprobante = 'BOLETA' | 'FACTURA' | 'NOTA_VENTA';
export type FormaPago = 'CONTADO' | 'CREDITO';

export interface DetalleVenta {
  id: number;
  producto_id: number;
  producto_nombre: string;
  cantidad: number;
  precio_unitario: number;
  descuento_porcentaje: number | null;
  subtotal: number;
}

export interface Venta {
  id: number;
  cliente_id: number;
  cliente_nombre: string;
  cliente_documento: string;
  tipo_comprobante: TipoComprobante;
  serie: string;
  numero: string;
  comprobante_completo: string;
  forma_pago: FormaPago;
  subtotal: number;
  descuento_general: number | null;
  igv: number;
  total: number;
  estado: EstadoVenta;
  observaciones: string | null;
  usuario_creacion: string | null;
  fecha_creacion: string;
  detalles?: DetalleVenta[];
  tiene_credito?: boolean;
}

/** Cuerpo de POST /ventas/api/crear (venta/CrearVentaRequest.java), solo venta al contado. */
export interface CrearVentaRequest {
  cliente_id: number | null;
  documento: string;
  tipo_comprobante: TipoComprobante;
  serie: string;
  forma_pago: FormaPago;
  descuento_general: number;
  observaciones: string | null;
  detalles: {
    producto_id: number;
    cantidad: number;
    precio_unitario: number;
    descuento_porcentaje: number;
  }[];
}

/** Producto de GET /productos/api/listarDisponibles (activo y con stock > 0). */
export interface ProductoDisponible {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagen: string | null;
  descuento: number | null;
  codigo: string;
}

/** Cliente para la venta: existente (id) o nuevo encontrado en RENIEC/SUNAT (id null). */
export interface ClienteVenta {
  id: number | null;
  nombre: string;
  documento: string;
}

/** Línea del carrito de la nueva venta. */
export interface ItemVenta {
  productoId: number;
  nombre: string;
  precioUnitario: number;
  descuentoPorcentaje: number;
  cantidad: number;
  stock: number;
}

export const TIPOS_COMPROBANTE: { valor: TipoComprobante; etiqueta: string }[] = [
  { valor: 'BOLETA', etiqueta: 'Boleta' },
  { valor: 'FACTURA', etiqueta: 'Factura' },
  { valor: 'NOTA_VENTA', etiqueta: 'Nota de venta' },
];

const redondear = (n: number): number => Math.round(n * 100) / 100;

/** Regla SUNAT: la factura solo se emite a un RUC (11 dígitos). */
export function puedeEmitirFactura(documento: string): boolean {
  return /^\d{11}$/.test(documento.trim());
}

/** DNI (8 dígitos) o RUC (11 dígitos). */
export function documentoValido(documento: string): boolean {
  return /^(\d{8}|\d{11})$/.test(documento.trim());
}

/** Subtotal de una línea aplicando su descuento porcentual. */
export function subtotalItem(i: ItemVenta): number {
  return redondear(i.precioUnitario * (1 - i.descuentoPorcentaje / 100) * i.cantidad);
}

/** Total de la venta: suma de líneas menos el descuento general (%). */
export function totalVenta(items: ItemVenta[], descuentoGeneral = 0): number {
  const subtotal = items.reduce((s, i) => s + subtotalItem(i), 0);
  return redondear(subtotal * (1 - descuentoGeneral / 100));
}

/** Agrega un producto al carrito; si ya está, suma 1 sin pasar el stock. */
export function agregarItem(items: ItemVenta[], p: ProductoDisponible): ItemVenta[] {
  const existente = items.find((i) => i.productoId === p.id);
  if (existente) return cambiarCantidad(items, p.id, existente.cantidad + 1);
  return [
    ...items,
    {
      productoId: p.id,
      nombre: p.nombre,
      precioUnitario: p.precio,
      descuentoPorcentaje: p.descuento ?? 0,
      cantidad: 1,
      stock: p.stock,
    },
  ];
}

/** Cambia la cantidad de una línea, limitada entre 1 y el stock disponible. */
export function cambiarCantidad(items: ItemVenta[], productoId: number, cantidad: number): ItemVenta[] {
  return items.map((i) =>
    i.productoId === productoId
      ? { ...i, cantidad: Math.min(i.stock, Math.max(1, Math.floor(cantidad) || 1)) }
      : i,
  );
}
