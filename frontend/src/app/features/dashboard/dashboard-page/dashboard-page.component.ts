import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { DashboardService, ProductoMasVendido, Resumen, VentaPorDia } from '../dashboard.service';

/** Vista /dashboard: indicadores de ventas, tendencia de los últimos 7 días y productos más vendidos. */
@Component({
  selector: 'app-dashboard-page',
  imports: [DecimalPipe, DatePipe],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly resumen = signal<Resumen | null>(null);
  protected readonly tendencia = signal<VentaPorDia[]>([]);
  protected readonly top = signal<ProductoMasVendido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  /** Mayor total del periodo, para escalar la altura de las barras. */
  protected readonly maximo = computed(() => Math.max(1, ...this.tendencia().map((d) => d.total)));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({ resumen: this.service.resumen(), tendencia: this.service.tendencia(7), top: this.service.masVendidos(5) }).subscribe({
      next: ({ resumen, tendencia, top }) => {
        this.resumen.set(resumen);
        this.tendencia.set(tendencia);
        this.top.set(top);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.error.set(e instanceof ApiError || e instanceof Error ? e.message : 'No se pudieron cargar los indicadores');
      },
    });
  }

  altura(total: number): number {
    return Math.round((total / this.maximo()) * 100);
  }
}
