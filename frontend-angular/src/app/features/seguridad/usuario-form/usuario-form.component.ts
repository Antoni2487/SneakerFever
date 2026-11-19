import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { nombreUsuario, sinEspacios, sinEspaciosEnBlanco } from '../../../shared/forms/validators';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { Perfil, Usuario } from '../../../shared/models/usuario';
import { SeguridadService, UsuarioRequest } from '../seguridad.service';

/** Crear/editar usuario. Al editar, la contraseña es opcional (vacía = se conserva). */
@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  template: `
    <app-modal [open]="open()" [title]="usuario() ? 'Editar usuario' : 'Nuevo usuario'" (closed)="closed.emit()">
      @if (error(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}</div>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate id="form-usuario">
        <div class="form-group">
          <label for="u-nombre">Nombre completo *</label>
          <input id="u-nombre" class="input" formControlName="nombre" [class.is-invalid]="invalido('nombre')" />
          <app-field-error [control]="form.controls.nombre" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="u-usuario">Usuario *</label>
            <input id="u-usuario" class="input" formControlName="usuario" autocomplete="off" [class.is-invalid]="invalido('usuario')" />
            <app-field-error [control]="form.controls.usuario" />
          </div>
          <div class="form-group">
            <label for="u-correo">Correo *</label>
            <input id="u-correo" class="input" type="email" formControlName="correo" [class.is-invalid]="invalido('correo')" />
            <app-field-error [control]="form.controls.correo" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="u-clave">Contraseña {{ usuario() ? '(dejar vacía para no cambiarla)' : '*' }}</label>
            <input id="u-clave" class="input" type="password" formControlName="clave" autocomplete="new-password" [class.is-invalid]="invalido('clave')" />
            <app-field-error [control]="form.controls.clave" />
          </div>
          <div class="form-group">
            <label for="u-perfil">Perfil (rol) *</label>
            <select id="u-perfil" class="input" formControlName="perfilId" [class.is-invalid]="invalido('perfilId')">
              <option [ngValue]="null" disabled>Selecciona un perfil</option>
              @for (p of perfiles(); track p.id) {
                <option [ngValue]="p.id">{{ p.nombre }}</option>
              }
            </select>
            <app-field-error [control]="form.controls.perfilId" />
          </div>
        </div>
        <label class="check"><input type="checkbox" formControlName="estado" /> Usuario activo</label>
      </form>
      <div footer>
        <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="form-usuario" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class UsuarioFormComponent {
  private readonly service = inject(SeguridadService);
  private readonly toast = inject(ToastService);

  readonly usuario = input<Usuario | null>(null);
  readonly open = input(false);
  readonly perfiles = input<Perfil[]>([]);
  readonly saved = output<Usuario>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).group({
    nombre: ['', [Validators.required, sinEspaciosEnBlanco, Validators.minLength(2), Validators.maxLength(100)]],
    usuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50), nombreUsuario]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    clave: ['', [Validators.minLength(6), sinEspacios]],
    perfilId: [null as number | null, [Validators.required]],
    estado: [true],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const u = this.usuario();
      // La contraseña solo es obligatoria al crear.
      const clave = this.form.controls.clave;
      clave.setValidators(u ? [Validators.minLength(6), sinEspacios] : [Validators.required, Validators.minLength(6), sinEspacios]);
      this.form.reset({
        nombre: u?.nombre ?? '',
        usuario: u?.usuario ?? '',
        correo: u?.correo ?? '',
        clave: '',
        perfilId: u?.perfil?.id ?? null,
        estado: u ? u.estado === 1 : true,
      });
      this.error.set(null);
    });
  }

  invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && c.touched;
  }

  guardar(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const actual = this.usuario();
    const req: UsuarioRequest = {
      ...(actual ? { id: actual.id } : {}),
      nombre: (v.nombre ?? '').trim(),
      usuario: (v.usuario ?? '').trim(),
      correo: (v.correo ?? '').trim(),
      estado: !!v.estado,
      perfilId: Number(v.perfilId),
      ...(v.clave ? { clave: v.clave } : {}),
    };
    this.saving.set(true);
    this.error.set(null);
    this.service.guardarUsuario(req).subscribe({
      next: (u) => {
        this.saving.set(false);
        this.toast.success(actual ? 'Usuario actualizado' : 'Usuario creado');
        this.saved.emit(u);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        if (e instanceof ApiError && e.errors) applyServerErrors(this.form, e.errors);
        else this.error.set(e instanceof ApiError ? e.message : 'No se pudo guardar el usuario');
      },
    });
  }
}
