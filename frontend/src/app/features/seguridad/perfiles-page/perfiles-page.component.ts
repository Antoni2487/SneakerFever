import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Opcion, Perfil } from '../../../shared/models/usuario';
import { PerfilFormComponent } from '../perfil-form/perfil-form.component';
import { SeguridadService } from '../seguridad.service';

/** Vista /perfiles: roles del sistema y los módulos (permisos) que habilita cada uno. */
@Component({
  selector: 'app-perfiles-page',
  imports: [PerfilFormComponent, ConfirmDialogComponent],
  template: `
    <section class="page">
      <header class="page-header">
        <div>
          <h1>Perfiles y permisos</h1>
          <p class="text-muted">Cada perfil (rol) define qué módulos del panel puede usar</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="nuevo()"><i class="bi bi-shield-plus"></i> Nuevo perfil</button>
      </header>

      @if (cargando()) {
        <p class="empty">Cargando perfiles...</p>
      } @else if (errorCarga(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}
          <button type="button" class="btn btn-ghost btn-icon" (click)="cargar()">Reintentar</button>
        </div>
      } @else {
        <div class="tarjetas">
          @for (p of perfiles(); track p.id) {
            <article class="card perfil" [class.inactivo]="!p.estado">
              <header>
                <div>
                  <h2>{{ p.nombre }}</h2>
                  <p class="text-muted">{{ p.descripcion || 'Sin descripción' }}</p>
                </div>
                <span class="badge" [class.badge-success]="p.estado" [class.badge-muted]="!p.estado">
                  {{ p.estado ? 'Activo' : 'Inactivo' }}
                </span>
              </header>
              <div class="chips">
                @for (o of p.opciones; track o.id) {
                  <span class="chip">{{ o.permiso }}</span>
                } @empty {
                  <span class="text-muted">Sin módulos asignados</span>
                }
              </div>
              <footer>
                <small class="text-muted">{{ p.opciones.length }} módulo(s)</small>
                <div>
                  <button type="button" class="btn btn-ghost btn-icon" title="Editar" (click)="editar(p)"><i class="bi bi-pencil"></i></button>
                  <button type="button" class="btn btn-ghost btn-icon" [title]="p.estado ? 'Desactivar' : 'Activar'" (click)="cambiarEstado(p)">
                    <i class="bi" [class.bi-toggle-on]="p.estado" [class.bi-toggle-off]="!p.estado"></i>
                  </button>
                  <button type="button" class="btn btn-ghost btn-icon text-danger" title="Eliminar" (click)="aEliminar.set(p)"><i class="bi bi-trash"></i></button>
                </div>
              </footer>
            </article>
          }
        </div>
      }
    </section>

    <app-perfil-form [open]="formAbierto()" [perfil]="enEdicion()" [opciones]="opciones()"
      (saved)="alGuardar()" (closed)="formAbierto.set(false)" />

    <app-confirm-dialog [open]="!!aEliminar()" title="Eliminar perfil"
      [message]="'¿Eliminar el perfil «' + (aEliminar()?.nombre ?? '') + '»? Los usuarios con este perfil perderán sus permisos.'"
      confirmText="Eliminar" [danger]="true" [busy]="eliminando()"
      (confirmed)="confirmarEliminar()" (cancelled)="aEliminar.set(null)" />
  `,
  styleUrl: './perfiles-page.component.scss',
})
export class PerfilesPageComponent implements OnInit {
  private readonly service = inject(SeguridadService);
  private readonly toast = inject(ToastService);

  protected readonly perfiles = signal<Perfil[]>([]);
  protected readonly opciones = signal<Opcion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Perfil | null>(null);
  protected readonly aEliminar = signal<Perfil | null>(null);
  protected readonly eliminando = signal(false);

  ngOnInit(): void {
    this.cargar();
    this.service.opciones().subscribe({ next: (o) => this.opciones.set(o), error: () => undefined });
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.listarPerfiles().subscribe({
      next: (p) => {
        this.perfiles.set(p);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar los perfiles');
      },
    });
  }

  nuevo(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(p: Perfil): void {
    this.enEdicion.set(p);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(p: Perfil): void {
    this.service.cambiarEstadoPerfil(p.id).subscribe({
      next: () => {
        this.perfiles.update((l) => l.map((x) => (x.id === p.id ? { ...x, estado: !x.estado } : x)));
        this.toast.success(p.estado ? 'Perfil desactivado' : 'Perfil activado');
      },
      error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cambiar el estado'),
    });
  }

  confirmarEliminar(): void {
    const p = this.aEliminar();
    if (!p) return;
    this.eliminando.set(true);
    this.service.eliminarPerfil(p.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.perfiles.update((l) => l.filter((x) => x.id !== p.id));
        this.toast.success('Perfil eliminado');
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar el perfil');
      },
    });
  }
}
