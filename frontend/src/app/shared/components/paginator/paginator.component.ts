import { Component, input, output } from '@angular/core';

/** Controles de paginación. Recibe el estado por input() y avisa el cambio por output(). */
@Component({
  selector: 'app-paginator',
  template: `
    <nav class="paginator" aria-label="Paginación">
      <span class="info">{{ totalElements() }} registros · Página {{ page() + 1 }} de {{ totalPages() || 1 }}</span>
      <div class="acciones">
        <button type="button" class="btn btn-ghost" [disabled]="page() <= 0" (click)="ir(page() - 1)">
          <i class="bi bi-chevron-left"></i> Anterior
        </button>
        <button type="button" class="btn btn-ghost" [disabled]="page() >= totalPages() - 1" (click)="ir(page() + 1)">
          Siguiente <i class="bi bi-chevron-right"></i>
        </button>
      </div>
    </nav>
  `,
  styleUrl: './paginator.component.scss',
})
export class PaginatorComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly totalElements = input(0);
  readonly pageChange = output<number>();

  ir(pagina: number): void {
    this.pageChange.emit(pagina);
  }
}
