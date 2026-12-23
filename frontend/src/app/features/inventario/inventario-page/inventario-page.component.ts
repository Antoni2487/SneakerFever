import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { MOTIVOS, Movimiento, TIPOS, restaStock } from '../../../shared/models/inventario';
import { Producto } from '../../../shared/models/producto';
import { InventarioService } from '../inventario.service';
import { MovimientoFormComponent } from '../movimiento-form/movimiento-form.component';

/** Vista /inventario: últimos movimientos, registro de entradas/salidas y kardex por producto. */
@Component({
  selector: 'app-inventario-page',
  imports: [DatePipe, MovimientoFormComponent],
  templateUrl: './inventario-page.component.html',
  styleUrl: './inventario-page.component.scss',
})
export class InventarioPageComponent implements OnInit {
  private readonly service = inject(InventarioService);
  private readonly toast = inject(ToastService);

  protected readonly motivos = MOTIVOS;
  protected readonly restaStock = restaStock;
  protected readonly etiquetaTipo: Record<string, string> = Object.fromEntries(TIPOS.map((t) => [t.valor, t.etiqueta]));

  protected readonly productos = signal<Producto[]>([]);
  protected readonly ultimos = signal<Movimiento[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly formAbierto = signal(false);

  protected readonly productoKardex = signal<number | null>(null);
  protected readonly kardex = signal<Movimiento[]>([]);
  protected readonly cargandoKardex = signal(false);

  /** Productos en o por debajo de su stock mínimo. */
  protected readonly stockBajo = computed(() => this.productos().filter((p) => p.estado === 1 && p.stock <= p.stockMinimo));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.productos().subscribe({
      next: (p) => this.productos.set(p),
      error: () => undefined,
    });
    this.service.ultimos().subscribe({
      next: (m) => {
        this.ultimos.set(m);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar los movimientos');
      },
    });
  }

  verKardex(id: number | null): void {
    this.productoKardex.set(id);
    this.kardex.set([]);
    if (!id) return;
    this.cargandoKardex.set(true);
    this.service.kardex(id).subscribe({
      next: (k) => {
        this.kardex.set(k);
        this.cargandoKardex.set(false);
      },
      error: (e: unknown) => {
        this.cargandoKardex.set(false);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cargar el kardex');
      },
    });
  }

  alRegistrar(m: Movimiento): void {
    this.formAbierto.set(false);
    this.cargar();
    // Si el kardex abierto es de ese producto, se refresca para ver la nueva línea.
    if (this.productoKardex() === m.productoId) this.verKardex(m.productoId);
  }
}
