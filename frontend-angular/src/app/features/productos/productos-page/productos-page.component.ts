import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { Pagina } from '../../../core/http/api.types';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PaginatorComponent } from '../../../shared/components/paginator/paginator.component';
import { Categoria } from '../../../shared/models/categoria';
import { Marca, Producto, precioFinal } from '../../../shared/models/producto';
import { ProductoFormComponent } from '../producto-form/producto-form.component';
import { ProductoService } from '../producto.service';

const TAMANO = 10;

/** Vista /productos: listado paginado en el servidor con búsqueda, alta, edición, estado y eliminación. */
@Component({
  selector: 'app-productos-page',
  imports: [DecimalPipe, PaginatorComponent, ProductoFormComponent, ConfirmDialogComponent],
  templateUrl: './productos-page.component.html',
  styleUrl: './productos-page.component.scss',
})
export class ProductosPageComponent implements OnInit {
  private readonly service = inject(ProductoService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly busqueda$ = new Subject<string>();

  protected readonly pagina = signal<Pagina<Producto>>({ data: [], page: 0, size: TAMANO, totalElements: 0, totalPages: 0 });
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly q = signal('');

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly marcas = signal<Marca[]>([]);
  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Producto | null>(null);
  protected readonly aEliminar = signal<Producto | null>(null);
  protected readonly eliminando = signal(false);

  protected readonly precioFinal = precioFinal;

  ngOnInit(): void {
    // Búsqueda en el servidor: espera 300 ms sin teclear y vuelve a la página 0.
    this.busqueda$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => {
        this.q.set(texto);
        this.cargar(0);
      });
    this.cargar(0);
    this.service.categoriasActivas().subscribe({ next: (c) => this.categorias.set(c), error: () => undefined });
    this.service.marcasActivas().subscribe({ next: (m) => this.marcas.set(m), error: () => undefined });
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
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar los productos');
      },
    });
  }

  nuevo(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(p: Producto): void {
    this.enEdicion.set(p);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(p: Producto): void {
    this.service.cambiarEstado(p.id).subscribe({
      next: (act) => {
        this.pagina.update((pg) => ({ ...pg, data: pg.data.map((x) => (x.id === act.id ? act : x)) }));
        this.toast.success(act.estado === 1 ? 'Producto activado' : 'Producto desactivado');
      },
      error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cambiar el estado'),
    });
  }

  confirmarEliminar(): void {
    const p = this.aEliminar();
    if (!p) return;
    this.eliminando.set(true);
    this.service.eliminar(p.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.success('Producto eliminado');
        // Si era el último de la página, retrocede una.
        const pg = this.pagina();
        this.cargar(pg.data.length === 1 && pg.page > 0 ? pg.page - 1 : pg.page);
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar el producto');
      },
    });
  }
}
