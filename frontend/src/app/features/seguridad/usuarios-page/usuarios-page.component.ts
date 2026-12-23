import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Perfil, Usuario } from '../../../shared/models/usuario';
import { SeguridadService } from '../seguridad.service';
import { UsuarioFormComponent } from '../usuario-form/usuario-form.component';

/** Vista /usuarios: listado, búsqueda, alta, edición, activar/desactivar y eliminación de usuarios. */
@Component({
  selector: 'app-usuarios-page',
  imports: [UsuarioFormComponent, ConfirmDialogComponent],
  template: `
    <section class="page">
      <header class="page-header">
        <div>
          <h1>Usuarios</h1>
          <p class="text-muted">Cuentas con acceso al panel y su perfil (rol)</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="nuevo()"><i class="bi bi-person-plus"></i> Nuevo usuario</button>
      </header>

      <div class="card">
        <div class="toolbar">
          <input class="input buscar" type="search" placeholder="Buscar por nombre, usuario o correo..." aria-label="Buscar usuario"
            [value]="busqueda()" (input)="busqueda.set($any($event.target).value)" />
          <span class="text-muted">{{ filtrados().length }} de {{ usuarios().length }}</span>
        </div>

        @if (cargando()) {
          <p class="empty">Cargando usuarios...</p>
        } @else if (errorCarga(); as mensaje) {
          <div class="alert alert-error" role="alert">{{ mensaje }}
            <button type="button" class="btn btn-ghost btn-icon" (click)="cargar()">Reintentar</button>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Perfil</th><th>Estado</th><th class="acciones">Acciones</th></tr>
              </thead>
              <tbody>
                @for (u of filtrados(); track u.id) {
                  <tr [class.inactivo]="u.estado !== 1">
                    <td class="nombre">{{ u.nombre }} @if (u.id === actualId()) { <span class="badge badge-primary">Tú</span> }</td>
                    <td>{{ u.usuario }}</td>
                    <td class="text-muted">{{ u.correo }}</td>
                    <td>{{ u.perfil?.nombre ?? '—' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="u.estado === 1" [class.badge-muted]="u.estado !== 1">
                        {{ u.estado === 1 ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td class="acciones">
                      <button type="button" class="btn btn-ghost btn-icon" title="Editar" (click)="editar(u)"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-ghost btn-icon" [disabled]="u.id === actualId()"
                        [title]="u.estado === 1 ? 'Desactivar' : 'Activar'" (click)="cambiarEstado(u)">
                        <i class="bi" [class.bi-toggle-on]="u.estado === 1" [class.bi-toggle-off]="u.estado !== 1"></i>
                      </button>
                      <button type="button" class="btn btn-ghost btn-icon text-danger" [disabled]="u.id === actualId()"
                        title="Eliminar" (click)="aEliminar.set(u)"><i class="bi bi-trash"></i></button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="empty">Ningún usuario coincide con la búsqueda.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </section>

    <app-usuario-form [open]="formAbierto()" [usuario]="enEdicion()" [perfiles]="perfiles()"
      (saved)="alGuardar()" (closed)="formAbierto.set(false)" />

    <app-confirm-dialog [open]="!!aEliminar()" title="Eliminar usuario"
      [message]="'¿Eliminar al usuario «' + (aEliminar()?.usuario ?? '') + '»? Perderá el acceso al panel.'"
      confirmText="Eliminar" [danger]="true" [busy]="eliminando()"
      (confirmed)="confirmarEliminar()" (cancelled)="aEliminar.set(null)" />
  `,
  styles: `
    .buscar { max-width: 360px; }
    .nombre { font-weight: 600; }
    .acciones { text-align: right; white-space: nowrap; }
    tr.inactivo td { opacity: 0.6; }
  `,
})
export class UsuariosPageComponent implements OnInit {
  private readonly service = inject(SeguridadService);
  private readonly toast = inject(ToastService);

  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly actualId = signal<number | null>(null);
  protected readonly perfiles = signal<Perfil[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly formAbierto = signal(false);
  protected readonly enEdicion = signal<Usuario | null>(null);
  protected readonly aEliminar = signal<Usuario | null>(null);
  protected readonly eliminando = signal(false);

  protected readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.usuarios();
    return this.usuarios().filter((u) =>
      [u.nombre, u.usuario, u.correo].some((campo) => campo?.toLowerCase().includes(q)),
    );
  });

  ngOnInit(): void {
    this.cargar();
    this.service.perfilesActivos().subscribe({ next: (p) => this.perfiles.set(p), error: () => undefined });
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.service.listarUsuarios().subscribe({
      next: ({ usuarios, actualId }) => {
        this.usuarios.set(usuarios);
        this.actualId.set(actualId);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(e instanceof ApiError ? e.message : 'No se pudieron cargar los usuarios');
      },
    });
  }

  nuevo(): void {
    this.enEdicion.set(null);
    this.formAbierto.set(true);
  }

  editar(u: Usuario): void {
    this.enEdicion.set(u);
    this.formAbierto.set(true);
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.cargar();
  }

  cambiarEstado(u: Usuario): void {
    this.service.cambiarEstadoUsuario(u.id).subscribe({
      next: (act) => {
        this.usuarios.update((l) => l.map((x) => (x.id === act.id ? act : x)));
        this.toast.success(act.estado === 1 ? 'Usuario activado' : 'Usuario desactivado');
      },
      error: (e: unknown) => this.toast.error(e instanceof ApiError ? e.message : 'No se pudo cambiar el estado'),
    });
  }

  confirmarEliminar(): void {
    const u = this.aEliminar();
    if (!u) return;
    this.eliminando.set(true);
    this.service.eliminarUsuario(u.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.usuarios.update((l) => l.filter((x) => x.id !== u.id));
        this.toast.success('Usuario eliminado');
      },
      error: (e: unknown) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar el usuario');
      },
    });
  }
}
