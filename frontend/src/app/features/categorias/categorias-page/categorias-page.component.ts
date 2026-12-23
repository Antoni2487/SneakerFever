import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Categoria } from '../../../shared/models/categoria';
import { CategoriaFormComponent } from '../categoria-form/categoria-form.component';
import { CategoriaService } from '../categoria.service';

/** Vista /categorias: listado, búsqueda, alta, edición, cambio de estado y eliminación. */
@Component({
  selector: 'app-categorias-page',
  imports: [CategoriaFormComponent, ConfirmDialogComponent],
  templateUrl: './categorias-page.component.html',
  styleUrl: './categorias-page.component.scss',
})
export class CategoriasPageComponent implements OnInit {
  private readonly service = inject(CategoriaService);
  private readonly toast = inject(ToastService);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly busqueda = signal('');

  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Categoria | null>(null);
  protected readonly aEliminar = signal<Categoria | null>(null);
  protected readonly eliminando = signal(false);

  protected readonly filtradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return q ? this.categorias().filter((c) => c.nombre.toLowerCase().includes(q)) : this.categorias();
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.listar().subscribe({
      next: (lista) => {
        this.categorias.set(lista);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar las categorías');
      },
    });
  }

  nueva(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(c: Categoria): void {
    this.enEdicion.set(c);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(c: Categoria): void {
    this.service.cambiarEstado(c.id).subscribe({
      next: (act) => {
        this.categorias.update((l) => l.map((x) => (x.id === act.id ? act : x)));
        this.toast.success(act.estado === 1 ? 'Categoría activada' : 'Categoría desactivada');
      },
      error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cambiar el estado'),
    });
  }

  confirmarEliminar(): void {
    const c = this.aEliminar();
    if (!c) return;
    this.eliminando.set(true);
    this.service.eliminar(c.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.categorias.update((l) => l.filter((x) => x.id !== c.id));
        this.toast.success('Categoría eliminada');
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar la categoría');
      },
    });
  }
}
