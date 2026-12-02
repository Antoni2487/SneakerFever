import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { Pagina } from '../../../core/http/api.types';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PaginatorComponent } from '../../../shared/components/paginator/paginator.component';
import { Cliente } from '../../../shared/models/cliente';
import { ClienteFormComponent } from '../cliente-form/cliente-form.component';
import { ClienteService } from '../cliente.service';

const TAMANO = 10;

/** Vista /clientes: listado paginado en el servidor con búsqueda, alta, edición, estado y eliminación. */
@Component({
  selector: 'app-clientes-page',
  imports: [PaginatorComponent, ClienteFormComponent, ConfirmDialogComponent],
  templateUrl: './clientes-page.component.html',
  styleUrl: './clientes-page.component.scss',
})
export class ClientesPageComponent implements OnInit {
  private readonly service = inject(ClienteService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly busqueda$ = new Subject<string>();

  protected readonly pagina = signal<Pagina<Cliente>>({ data: [], page: 0, size: TAMANO, totalElements: 0, totalPages: 0 });
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly q = signal('');

  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Cliente | null>(null);
  protected readonly aEliminar = signal<Cliente | null>(null);
  protected readonly eliminando = signal(false);

  ngOnInit(): void {
    // Búsqueda en el servidor: espera 300 ms sin teclear y vuelve a la página 0.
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
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar los clientes');
      },
    });
  }

  nuevo(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(p: Cliente): void {
    this.enEdicion.set(p);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(p: Cliente): void {
    this.service.cambiarEstado(p.id).subscribe({
      next: (act) => {
        this.pagina.update((pg) => ({ ...pg, data: pg.data.map((x) => (x.id === act.id ? act : x)) }));
        this.toast.success(act.estado === 1 ? 'Cliente activado' : 'Cliente desactivado');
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
        this.toast.success('Cliente eliminado');
        // Si era el último de la página, retrocede una.
        const pg = this.pagina();
        this.cargar(pg.data.length === 1 && pg.page > 0 ? pg.page - 1 : pg.page);
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar el cliente');
      },
    });
  }
}
