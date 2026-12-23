import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { sinEspaciosEnBlanco } from '../../../shared/forms/validators';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { Categoria, CategoriaRequest } from '../../../shared/models/categoria';
import { CategoriaService } from '../categoria.service';

/**
 * Formulario de crear/editar categoría en un modal.
 * Entrada: [categoria] (null = nueva) y [open]. Salidas: (saved) con la categoría guardada y (closed).
 */
@Component({
  selector: 'app-categoria-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  template: `
    <app-modal [open]="open()" [title]="categoria() ? 'Editar categoría' : 'Nueva categoría'" (closed)="cerrar()">
      @if (error(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}</div>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate id="form-categoria">
        <div class="form-group">
          <label for="cat-nombre">Nombre *</label>
          <input
            id="cat-nombre"
            class="input"
            formControlName="nombre"
            maxlength="100"
            [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched"
          />
          <app-field-error [control]="form.controls.nombre" />
        </div>
        <div class="form-group">
          <label for="cat-descripcion">Descripción</label>
          <textarea
            id="cat-descripcion"
            class="input"
            rows="3"
            formControlName="descripcion"
            [class.is-invalid]="form.controls.descripcion.invalid && form.controls.descripcion.touched"
          ></textarea>
          <small class="text-muted">{{ form.controls.descripcion.value.length }}/500</small>
          <app-field-error [control]="form.controls.descripcion" />
        </div>
      </form>
      <div footer>
        <button type="button" class="btn btn-ghost" (click)="cerrar()">Cancelar</button>
        <button type="submit" form="form-categoria" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class CategoriaFormComponent {
  private readonly service = inject(CategoriaService);
  private readonly toast = inject(ToastService);

  readonly categoria = input<Categoria | null>(null);
  readonly open = input(false);
  readonly saved = output<Categoria>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, sinEspaciosEnBlanco, Validators.minLength(2), Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    // Cada vez que se abre, carga la categoría a editar o limpia el formulario.
    effect(() => {
      if (!this.open()) return;
      const c = this.categoria();
      this.form.reset({ nombre: c?.nombre ?? '', descripcion: c?.descripcion ?? '' });
      this.error.set(null);
    });
  }

  guardar(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nombre, descripcion } = this.form.getRawValue();
    const req: CategoriaRequest = { nombre: nombre.trim(), descripcion: descripcion.trim() || null };
    const actual = this.categoria();
    const peticion = actual ? this.service.actualizar(actual.id, req) : this.service.crear(req);

    this.saving.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: (guardada) => {
        this.saving.set(false);
        this.toast.success(actual ? 'Categoría actualizada' : 'Categoría creada');
        this.saved.emit(guardada);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        if (e instanceof ApiError) {
          applyServerErrors(this.form, e.errors);
          // Duplicado: el backend responde 400 solo con message → se muestra bajo el nombre.
          if (!e.errors && /existe/i.test(e.message)) {
            applyServerErrors(this.form, { nombre: e.message });
          } else if (!e.errors) {
            this.error.set(e.message);
          }
        } else {
          this.error.set('No se pudo guardar la categoría');
        }
      },
    });
  }

  cerrar(): void {
    this.closed.emit();
  }
}
