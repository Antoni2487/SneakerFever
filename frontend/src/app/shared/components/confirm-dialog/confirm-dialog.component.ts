import { Component, input, output } from '@angular/core';
import { ModalComponent } from '../modal/modal.component';

/** Pide confirmación antes de una acción (eliminar, anular...). Reutiliza app-modal. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent],
  template: `
    @if (open()) {
      <app-modal [open]="true" [title]="title()" (closed)="cancelled.emit()">
        <p class="mensaje">{{ message() }}</p>
        <div footer>
          <button type="button" class="btn btn-ghost" (click)="cancelled.emit()">Cancelar</button>
          <button
            type="button"
            class="btn"
            [class.btn-danger]="danger()"
            [class.btn-primary]="!danger()"
            [disabled]="busy()"
            (click)="confirmed.emit()"
          >
            {{ confirmText() }}
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    .mensaje {
      margin: 0;
    }
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirmar');
  readonly message = input('');
  readonly confirmText = input('Confirmar');
  readonly danger = input(false);
  readonly busy = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
