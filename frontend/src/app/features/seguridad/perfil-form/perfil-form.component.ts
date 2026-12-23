import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { sinEspaciosEnBlanco } from '../../../shared/forms/validators';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { Opcion, Perfil } from '../../../shared/models/usuario';
import { PerfilRequest, SeguridadService } from '../seguridad.service';

/** Crear/editar un perfil (rol) y marcar los módulos (permisos) que habilita. */
@Component({
  selector: 'app-perfil-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  template: `
    <app-modal [open]="open()" size="lg" [title]="perfil() ? 'Editar perfil' : 'Nuevo perfil'" (closed)="closed.emit()">
      @if (error(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}</div>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate id="form-perfil">
        <div class="form-row">
          <div class="form-group">
            <label for="pf-nombre">Nombre *</label>
            <input id="pf-nombre" class="input" formControlName="nombre"
              [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched" />
            <app-field-error [control]="form.controls.nombre" />
          </div>
          <div class="form-group">
            <label for="pf-desc">Descripción</label>
            <input id="pf-desc" class="input" formControlName="descripcion"
              [class.is-invalid]="form.controls.descripcion.invalid && form.controls.descripcion.touched" />
            <app-field-error [control]="form.controls.descripcion" />
          </div>
        </div>
      </form>

      <fieldset class="permisos">
        <legend>Módulos y permisos ({{ seleccion().size }} de {{ opciones().length }})</legend>
        <div class="grid">
          @for (o of opciones(); track o.id) {
            <label class="permiso" [class.marcado]="seleccion().has(o.id)">
              <input type="checkbox" [checked]="seleccion().has(o.id)" (change)="alternar(o.id)" />
              <span>
                <strong>{{ o.nombre }}</strong><br />
                <small class="text-muted">{{ o.permiso }}</small>
              </span>
            </label>
          }
        </div>
        @if (sinPermisos()) {
          <small class="field-error">Selecciona al menos un módulo</small>
        }
      </fieldset>

      <div footer>
        <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="form-perfil" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </app-modal>
  `,
  styleUrl: './perfil-form.component.scss',
})
export class PerfilFormComponent {
  private readonly service = inject(SeguridadService);
  private readonly toast = inject(ToastService);

  readonly perfil = input<Perfil | null>(null);
  readonly open = input(false);
  readonly opciones = input<Opcion[]>([]);
  readonly saved = output<Perfil>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  readonly seleccion = signal<Set<number>>(new Set());
  protected readonly sinPermisos = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, sinEspaciosEnBlanco, Validators.minLength(3), Validators.maxLength(50)]],
    descripcion: ['', [Validators.maxLength(255)]],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const p = this.perfil();
      this.form.reset({ nombre: p?.nombre ?? '', descripcion: p?.descripcion ?? '' });
      this.seleccion.set(new Set((p?.opciones ?? []).map((o) => o.id)));
      this.sinPermisos.set(false);
      this.error.set(null);
    });
  }

  alternar(id: number): void {
    this.seleccion.update((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    this.sinPermisos.set(this.seleccion().size === 0);
  }

  guardar(): void {
    if (this.saving()) return;
    this.sinPermisos.set(this.seleccion().size === 0);
    if (this.form.invalid || this.sinPermisos()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const actual = this.perfil();
    const req: PerfilRequest = {
      ...(actual ? { id: actual.id } : { estado: true }),
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim() || null,
      opciones: [...this.seleccion()],
    };
    this.saving.set(true);
    this.error.set(null);
    this.service.guardarPerfil(req).subscribe({
      next: (p) => {
        this.saving.set(false);
        this.toast.success(actual ? 'Perfil actualizado' : 'Perfil creado');
        this.saved.emit(p);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        if (e instanceof ApiError && e.errors) applyServerErrors(this.form, e.errors);
        else this.error.set(e instanceof ApiError ? e.message : 'No se pudo guardar el perfil');
      },
    });
  }
}
