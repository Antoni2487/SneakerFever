import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Marca } from '../../../shared/models/marca';
import { MarcaFormComponent } from '../marca-form/marca-form.component';
import { MarcaService } from '../marca.service';

/** Vista /marcas: listado, búsqueda, alta, edición, cambio de estado y eliminación. */
@Component({
  selector: 'app-marcas-page',
  imports: [MarcaFormComponent, ConfirmDialogComponent],
  templateUrl: './marcas-page.component.html',
  styleUrl: './marcas-page.component.scss',
})
export class MarcasPageComponent implements OnInit {
  private readonly service = inject(MarcaService);
  private readonly toast = inject(ToastService);

  protected readonly marcas = signal<Marca[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly busqueda = signal('');

  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Marca | null>(null);
  protected readonly aEliminar = signal<Marca | null>(null);
  protected readonly eliminando = signal(false);

  protected readonly filtradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return q ? this.marcas().filter((c) => c.nombre.toLowerCase().includes(q)) : this.marcas();
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.listar().subscribe({
      next: (lista) => {
        this.marcas.set(lista);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar las marcas');
      },
    });
  }

  nueva(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(c: Marca): void {
    this.enEdicion.set(c);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(c: Marca): void {
    this.service.cambiarEstado(c.id).subscribe({
      next: (act) => {
        this.marcas.update((l) => l.map((x) => (x.id === act.id ? act : x)));
        this.toast.success(act.estado === 1 ? 'Marca activada' : 'Marca desactivada');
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
        this.marcas.update((l) => l.filter((x) => x.id !== c.id));
        this.toast.success('Marca eliminada');
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar la marca');
      },
    });
  }
}
