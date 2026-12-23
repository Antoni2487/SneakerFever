import { Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { Venta } from '../../../shared/models/venta';

/** Detalle de una venta (comprobante, cliente, productos y totales). Solo lectura. */
@Component({
  selector: 'app-venta-detalle',
  imports: [ModalComponent, DecimalPipe, DatePipe],
  template: `
    @if (venta(); as v) {
      <app-modal [open]="true" size="lg" [title]="'Venta ' + v.comprobante_completo" (closed)="closed.emit()">
        <dl class="datos">
          <div><dt>Cliente</dt><dd>{{ v.cliente_nombre }} <small class="text-muted">({{ v.cliente_documento }})</small></dd></div>
          <div><dt>Fecha</dt><dd>{{ v.fecha_creacion | date: 'dd/MM/yyyy HH:mm' }}</dd></div>
          <div><dt>Forma de pago</dt><dd>{{ v.forma_pago === 'CONTADO' ? 'Contado' : 'Crédito' }}</dd></div>
          <div><dt>Estado</dt><dd>{{ v.estado === 'PAGADA' ? 'Pagada' : v.estado === 'ANULADA' ? 'Anulada' : 'Pendiente' }}</dd></div>
          <div><dt>Vendedor</dt><dd>{{ v.usuario_creacion ?? '—' }}</dd></div>
        </dl>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Producto</th><th class="num">Cant.</th><th class="num">P. unit.</th><th class="num">Dscto.</th><th class="num">Subtotal</th></tr>
            </thead>
            <tbody>
              @for (d of v.detalles ?? []; track d.id) {
                <tr>
                  <td>{{ d.producto_nombre }}</td>
                  <td class="num">{{ d.cantidad }}</td>
                  <td class="num">S/ {{ d.precio_unitario | number: '1.2-2' }}</td>
                  <td class="num">{{ d.descuento_porcentaje ? (d.descuento_porcentaje | number: '1.0-2') + '%' : '—' }}</td>
                  <td class="num">S/ {{ d.subtotal | number: '1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="totales">
          <span>Subtotal: S/ {{ v.subtotal | number: '1.2-2' }}</span>
          <span>IGV: S/ {{ v.igv | number: '1.2-2' }}</span>
          <strong>Total: S/ {{ v.total | number: '1.2-2' }}</strong>
        </div>
        @if (v.observaciones) {
          <p class="text-muted">Obs.: {{ v.observaciones }}</p>
        }
        <div footer>
          <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cerrar</button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    @use 'variables' as *;
    .datos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: $space-3;
      margin: 0 0 $space-4;
      dt { font-size: $font-size-sm; color: $color-muted; }
      dd { margin: 0; font-weight: 600; }
    }
    .num { text-align: right; white-space: nowrap; }
    .totales {
      display: flex;
      justify-content: flex-end;
      gap: $space-6;
      margin-top: $space-3;
      strong { font-size: $font-size-lg; }
    }
  `,
})
export class VentaDetalleComponent {
  readonly venta = input<Venta | null>(null);
  readonly closed = output<void>();
}
