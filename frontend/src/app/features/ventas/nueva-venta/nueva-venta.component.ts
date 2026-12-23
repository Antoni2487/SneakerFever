import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import {
  ClienteVenta,
  CrearVentaRequest,
  ItemVenta,
  ProductoDisponible,
  TIPOS_COMPROBANTE,
  TipoComprobante,
  Venta,
  agregarItem,
  cambiarCantidad,
  documentoValido,
  puedeEmitirFactura,
  subtotalItem,
  totalVenta,
} from '../../../shared/models/venta';
import { VentaService } from '../venta.service';

/**
 * Registro de una venta al contado:
 * cliente por DNI/RUC → comprobante y serie → productos (sin pasar el stock) → total → POST.
 */
@Component({
  selector: 'app-nueva-venta',
  imports: [ModalComponent, FormsModule, DecimalPipe],
  templateUrl: './nueva-venta.component.html',
  styleUrl: './nueva-venta.component.scss',
})
export class NuevaVentaComponent {
  private readonly service = inject(VentaService);
  private readonly toast = inject(ToastService);

  readonly open = input(false);
  readonly saved = output<Venta>();
  readonly closed = output<void>();

  protected readonly tipos = TIPOS_COMPROBANTE;
  protected readonly subtotalItem = subtotalItem;

  readonly documento = signal('');
  readonly cliente = signal<ClienteVenta | null>(null);
  readonly buscando = signal(false);
  readonly errorCliente = signal<string | null>(null);

  readonly tipo = signal<TipoComprobante>('BOLETA');
  readonly serie = signal<string | null>(null);

  readonly productos = signal<ProductoDisponible[]>([]);
  readonly filtro = signal('');
  readonly items = signal<ItemVenta[]>([]);
  readonly descuentoGeneral = signal(0);
  readonly observaciones = signal('');
  readonly saving = signal(false);

  readonly facturaPermitida = computed(() => puedeEmitirFactura(this.cliente()?.documento ?? ''));
  readonly total = computed(() => totalVenta(this.items(), this.descuentoGeneral()));
  readonly productosFiltrados = computed(() => {
    const q = this.filtro().trim().toLowerCase();
    const lista = this.productos();
    return (q ? lista.filter((p) => p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)) : lista).slice(0, 8);
  });
  readonly puedeRegistrar = computed(
    () => !!this.cliente() && this.items().length > 0 && !!this.serie() && !this.saving(),
  );

  constructor() {
    // Al abrir: limpia todo, carga productos disponibles y la serie del tipo por defecto.
    effect(() => {
      if (!this.open()) return;
      this.reiniciar();
      this.service.productosDisponibles().subscribe({
        next: (p) => this.productos.set(p),
        error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudieron cargar los productos'),
      });
      this.cambiarTipo('BOLETA');
    });
  }

  private reiniciar(): void {
    this.documento.set('');
    this.cliente.set(null);
    this.errorCliente.set(null);
    this.items.set([]);
    this.filtro.set('');
    this.descuentoGeneral.set(0);
    this.observaciones.set('');
    this.saving.set(false);
  }

  buscarCliente(): void {
    const doc = this.documento().trim();
    if (!documentoValido(doc)) {
      this.errorCliente.set('El documento debe ser DNI (8 dígitos) o RUC (11 dígitos)');
      return;
    }
    this.buscando.set(true);
    this.errorCliente.set(null);
    this.service.buscarCliente(doc).subscribe({
      next: (c) => this.seleccionarCliente(c),
      error: (e: unknown) => {
        if (e instanceof ApiError && e.status === 404) {
          // No está registrado: se consulta RENIEC/SUNAT y el backend lo crea al registrar la venta.
          this.service.consultarDocumento(doc).subscribe({
            next: (c) => this.seleccionarCliente(c),
            error: (e2: unknown) => {
              this.buscando.set(false);
              this.errorCliente.set(e2 instanceof ApiError ? e2.message : 'No se encontraron datos del documento');
            },
          });
        } else {
          this.buscando.set(false);
          this.errorCliente.set(e instanceof ApiError ? e.message : 'No se pudo buscar el cliente');
        }
      },
    });
  }

  private seleccionarCliente(c: ClienteVenta): void {
    this.buscando.set(false);
    this.cliente.set(c);
    // Regla SUNAT: DNI → boleta; RUC → factura.
    this.cambiarTipo(puedeEmitirFactura(c.documento) ? 'FACTURA' : 'BOLETA');
  }

  cambiarTipo(tipo: TipoComprobante): void {
    this.tipo.set(tipo);
    this.serie.set(null);
    this.service.serieActiva(tipo).subscribe({
      next: (s) => {
        this.serie.set(s);
        if (!s) this.toast.error(`No hay series activas para ${tipo}`);
      },
      error: () => this.toast.error('No se pudo obtener la serie activa'),
    });
  }

  agregar(p: ProductoDisponible): void {
    this.items.update((lista) => agregarItem(lista, p));
  }

  cantidad(productoId: number, valor: number): void {
    this.items.update((lista) => cambiarCantidad(lista, productoId, valor));
  }

  quitar(productoId: number): void {
    this.items.update((lista) => lista.filter((i) => i.productoId !== productoId));
  }

  registrar(): void {
    const c = this.cliente();
    const serie = this.serie();
    if (!this.puedeRegistrar() || !c || !serie) return;
    const req: CrearVentaRequest = {
      cliente_id: c.id,
      documento: c.documento,
      tipo_comprobante: this.tipo(),
      serie,
      forma_pago: 'CONTADO',
      descuento_general: this.descuentoGeneral() || 0,
      observaciones: this.observaciones().trim() || null,
      detalles: this.items().map((i) => ({
        producto_id: i.productoId,
        cantidad: i.cantidad,
        precio_unitario: i.precioUnitario,
        descuento_porcentaje: i.descuentoPorcentaje,
      })),
    };
    this.saving.set(true);
    this.service.crear(req).subscribe({
      next: (v) => {
        this.saving.set(false);
        this.toast.success(`Venta registrada: ${v.comprobante_completo}`);
        this.saved.emit(v);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo registrar la venta');
      },
    });
  }
}
