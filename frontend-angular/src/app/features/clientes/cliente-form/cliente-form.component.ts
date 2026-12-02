import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { documentoIdentidad, sinEspaciosEnBlanco, telefono } from '../../../shared/forms/validators';
import { Cliente, ClienteRequest } from '../../../shared/models/cliente';
import { ClienteService } from '../cliente.service';

/** Formulario de crear/editar cliente. Puede autocompletar el nombre desde RENIEC/SUNAT. */
@Component({
  selector: 'app-cliente-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  template: `
    <app-modal [open]="open()" [title]="cliente() ? 'Editar cliente' : 'Nuevo cliente'" (closed)="closed.emit()">
      @if (error(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}</div>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate id="form-cliente">
        <div class="form-group">
          <label for="cli-documento">DNI / RUC *</label>
          <div class="con-boton">
            <input id="cli-documento" class="input" formControlName="documento" maxlength="11" inputmode="numeric"
              [class.is-invalid]="form.controls.documento.invalid && form.controls.documento.touched" />
            <button type="button" class="btn btn-ghost" [disabled]="consultando() || form.controls.documento.invalid" (click)="consultar()"
              title="Consultar en RENIEC/SUNAT">
              <i class="bi bi-search"></i> {{ consultando() ? 'Consultando...' : 'Consultar' }}
            </button>
          </div>
          <app-field-error [control]="form.controls.documento" />
        </div>
        <div class="form-group">
          <label for="cli-nombre">Nombre o razón social *</label>
          <input id="cli-nombre" class="input" formControlName="nombre" maxlength="200"
            [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched" />
          <app-field-error [control]="form.controls.nombre" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="cli-telefono">Teléfono *</label>
            <input id="cli-telefono" class="input" formControlName="telefono" maxlength="9" inputmode="numeric"
              [class.is-invalid]="form.controls.telefono.invalid && form.controls.telefono.touched" />
            <app-field-error [control]="form.controls.telefono" />
          </div>
          <div class="form-group">
            <label for="cli-correo">Correo</label>
            <input id="cli-correo" class="input" type="email" formControlName="correo" maxlength="100"
              [class.is-invalid]="form.controls.correo.invalid && form.controls.correo.touched" />
            <app-field-error [control]="form.controls.correo" />
          </div>
        </div>
      </form>
      <div footer>
        <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="form-cliente" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .con-boton {
      display: flex;
      gap: 0.5rem;
      .input { flex: 1; }
    }
  `,
})
export class ClienteFormComponent {
  private readonly service = inject(ClienteService);
  private readonly toast = inject(ToastService);

  readonly cliente = input<Cliente | null>(null);
  readonly open = input(false);
  readonly saved = output<Cliente>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  readonly consultando = signal(false);
  protected readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
    documento: ['', [Validators.required, documentoIdentidad]],
    nombre: ['', [Validators.required, sinEspaciosEnBlanco, Validators.minLength(2), Validators.maxLength(200)]],
    telefono: ['', [Validators.required, telefono]],
    correo: ['', [Validators.email, Validators.maxLength(100)]],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const c = this.cliente();
      this.form.reset({
        documento: c?.documento ?? '',
        nombre: c?.nombre ?? '',
        telefono: c?.telefono ?? '',
        correo: c?.correo ?? '',
      });
      this.error.set(null);
    });
  }

  consultar(): void {
    const doc = this.form.controls.documento.value.trim();
    this.consultando.set(true);
    this.service.consultarDocumento(doc).subscribe({
      next: (nombre) => {
        this.consultando.set(false);
        if (nombre) this.form.controls.nombre.setValue(nombre);
        else this.toast.error('No se encontraron datos del documento');
      },
      error: (e: unknown) => {
        this.consultando.set(false);
        this.toast.error(e instanceof ApiError ? e.message : 'No se pudo consultar el documento');
      },
    });
  }

  guardar(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const req: ClienteRequest = {
      documento: v.documento.trim(),
      nombre: v.nombre.trim(),
      telefono: v.telefono.trim(),
      correo: v.correo.trim() || null,
    };
    const actual = this.cliente();
    const peticion = actual ? this.service.actualizar(actual.id, req) : this.service.crear(req);
    this.saving.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: (guardado) => {
        this.saving.set(false);
        this.toast.success(actual ? 'Cliente actualizado' : 'Cliente registrado');
        this.saved.emit(guardado);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        if (e instanceof ApiError) {
          applyServerErrors(this.form, e.errors);
          if (!e.errors && /documento/i.test(e.message)) applyServerErrors(this.form, { documento: e.message });
          else if (!e.errors) this.error.set(e.message);
        } else {
          this.error.set('No se pudo guardar el cliente');
        }
      },
    });
  }
}
