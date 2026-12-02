import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { Pagina } from '../../../core/http/api.types';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PaginatorComponent } from '../../../shared/components/paginator/paginator.component';
import { Venta } from '../../../shared/models/venta';
import { NuevaVentaComponent } from '../nueva-venta/nueva-venta.component';
import { VentaDetalleComponent } from '../venta-detalle/venta-detalle.component';
import { VentaService } from '../venta.service';

const TAMANO = 10;

/** Vista /ventas: listado paginado, detalle, anulación y registro de venta al contado. */
@Component({
  selector: 'app-ventas-page',
  imports: [DecimalPipe, DatePipe, PaginatorComponent, ConfirmDialogComponent, NuevaVentaComponent, VentaDetalleComponent],
  templateUrl: './ventas-page.component.html',
  styleUrl: './ventas-page.component.scss',
})
export class VentasPageComponent implements OnInit {
  private readonly service = inject(VentaService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly busqueda$ = new Subject<string>();

  protected readonly pagina = signal<Pagina<Venta>>({ data: [], page: 0, size: TAMANO, totalElements: 0, totalPages: 0 });
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly q = signal('');

  protected readonly nuevaAbierta = signal(false);
  protected readonly detalle = signal<Venta | null>(null);
  protected readonly aAnular = signal<Venta | null>(null);
  protected readonly anulando = signal(false);
  protected readonly etiquetaEstado: Record<string, string> = { PAGADA: 'Pagada', PENDIENTE: 'Pendiente', ANULADA: 'Anulada' };

  ngOnInit(): void {
    this.busqueda$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => {
        this.q.set(texto);
        this.cargar(0);
      });
    this.cargar(0);
  }

  buscar(texto: string): void {
    this.busqueda$.next(texto);
  }

  cargar(page = this.pagina().page): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.pagina(page, TAMANO, this.q()).subscribe({
      next: (p) => {
        this.pagina.set(p);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar las ventas');
      },
    });
  }

  verDetalle(v: Venta): void {
    this.service.obtener(v.id).subscribe({
      next: (completa) => this.detalle.set(completa),
      error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cargar la venta'),
    });
  }

  alRegistrar(): void {
    this.nuevaAbierta.set(false);
    this.cargar(0);
  }

  confirmarAnular(): void {
    const v = this.aAnular();
    if (!v) return;
    this.anulando.set(true);
    this.service.anular(v.id).subscribe({
      next: (anulada) => {
        this.anulando.set(false);
        this.aAnular.set(null);
        this.pagina.update((pg) => ({ ...pg, data: pg.data.map((x) => (x.id === anulada.id ? anulada : x)) }));
        this.toast.success(`Venta ${anulada.comprobante_completo} anulada; el stock fue devuelto`);
      },
      error: (e: unknown) => {
        this.anulando.set(false);
        this.aAnular.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo anular la venta');
      },
    });
  }
}
