import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.toast-success]="t.tipo === 'success'" [class.toast-error]="t.tipo === 'error'" role="status">
          <i class="bi" [class.bi-check-circle-fill]="t.tipo === 'success'" [class.bi-exclamation-triangle-fill]="t.tipo === 'error'"></i>
          <span>{{ t.mensaje }}</span>
          <button type="button" aria-label="Cerrar" (click)="toast.dismiss(t.id)"><i class="bi bi-x"></i></button>
        </div>
      }
    </div>
  `,
  styleUrl: './toast-host.component.scss',
})
export class ToastHostComponent {
  protected readonly toast = inject(ToastService);
}
