import { Component, HostListener, input, output } from '@angular/core';

/**
 * Ventana modal genérica. El contenido se proyecta con <ng-content>; los botones
 * van en un elemento con el atributo `footer`. Avisa el cierre con (closed).
 */
@Component({
  selector: 'app-modal',
  template: `
    @if (open()) {
      <div class="backdrop" (click)="closed.emit()"></div>
      <section class="modal" [class.modal-lg]="size() === 'lg'" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <header>
          <h2>{{ title() }}</h2>
          <button type="button" class="cerrar" aria-label="Cerrar" (click)="closed.emit()">
            <i class="bi bi-x-lg"></i>
          </button>
        </header>
        <div class="cuerpo"><ng-content /></div>
        <footer><ng-content select="[footer]" /></footer>
      </section>
    }
  `,
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input('');
  readonly size = input<'md' | 'lg'>('md');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.open()) this.closed.emit();
  }
}
