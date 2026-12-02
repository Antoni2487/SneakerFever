import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { entero } from '../../../shared/forms/validators';
import {
  MOTIVOS,
  MOTIVOS_POR_TIPO,
  Movimiento,
  MotivoMovimiento,
  TIPOS,
  TipoMovimiento,
  restaStock,
  stockResultante,
} from '../../../shared/models/inventario';
import { Producto } from '../../../shared/models/producto';
import { InventarioService } from '../inventario.service';

/** Registra una entrada, salida, devolución o merma. Una salida no puede dejar el stock en negativo. */
@Component({
  selector: 'app-movimiento-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  template: `
    <app-modal [open]="open()" title="Registrar movimiento" (closed)="closed.emit()">
      @if (error(); as mensaje) {
        <div class="alert alert-error" role="alert">{{ mensaje }}</div>
      }
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate id="form-movimiento">
        <div class="form-group">
          <label for="mov-producto">Producto *</label>
          <select id="mov-producto" class="input" formControlName="productoId">
            <option [ngValue]="null" disabled>Elige un producto</option>
            @for (p of productos(); track p.id) {
              <option [ngValue]="p.id">{{ p.nombre }} · stock {{ p.stock }}</option>
            }
          </select>
          <app-field-error [control]="form.controls.productoId" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="mov-tipo">Tipo *</label>
            <select id="mov-tipo" class="input" formControlName="tipoMovimiento">
              @for (t of tipos; track t.valor) {
                <option [ngValue]="t.valor">{{ t.etiqueta }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label for="mov-motivo">Motivo *</label>
            <select id="mov-motivo" class="input" formControlName="motivo">
              @for (m of motivosDisponibles(); track m) {
                <option [ngValue]="m">{{ motivos[m] }}</option>
              }
            </select>
            <app-field-error [control]="form.controls.motivo" />
          </div>
        </div>
        <div class="form-group">
          <label for="mov-cantidad">Cantidad *</label>
          <input id="mov-cantidad" class="input" type="number" min="1" step="1" formControlName="cantidad" />
          <app-field-error [control]="form.controls.cantidad" />
          @if (producto(); as p) {
            <small class="text-muted">
              Stock actual {{ p.stock }} → quedará en <strong>{{ resultado() }}</strong>
            </small>
          }
        </div>
        <div class="form-group">
          <label for="mov-obs">Observaciones</label>
          <textarea id="mov-obs" class="input" rows="2" maxlength="500" formControlName="observaciones"
            placeholder="ej. Factura de compra F001-123"></textarea>
          <app-field-error [control]="form.controls.observaciones" />
        </div>
      </form>
      <div footer>
        <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="form-movimiento" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Registrando...' : 'Registrar movimiento' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class MovimientoFormComponent {
  private readonly service = inject(InventarioService);
  private readonly toast = inject(ToastService);

  readonly open = input(false);
  readonly productos = input<Producto[]>([]);
  readonly saved = output<Movimiento>();
  readonly closed = output<void>();

  protected readonly tipos = TIPOS;
  protected readonly motivos = MOTIVOS;
  readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).group(
    {
      productoId: [null as number | null, [Validators.required]],
      tipoMovimiento: ['ENTRADA' as TipoMovimiento, [Validators.required]],
      motivo: ['COMPRA' as MotivoMovimiento, [Validators.required]],
      cantidad: [1 as number | null, [Validators.required, Validators.min(1), Validators.max(100000), entero]],
      observaciones: ['', [Validators.maxLength(500)]],
    },
    { validators: (g) => this.validarStock(g) },
  );

  private readonly valor = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  readonly producto = computed(() => this.productos().find((p) => p.id === this.valor().productoId) ?? null);
  readonly motivosDisponibles = computed(() => MOTIVOS_POR_TIPO[(this.valor().tipoMovimiento ?? 'ENTRADA') as TipoMovimiento]);
  readonly resultado = computed(() => {
    const p = this.producto();
    const v = this.valor();
    return p ? stockResultante(p.stock, v.tipoMovimiento as TipoMovimiento, Number(v.cantidad) || 0) : 0;
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      this.form.reset({ productoId: null, tipoMovimiento: 'ENTRADA', motivo: 'COMPRA', cantidad: 1, observaciones: '' });
      this.error.set(null);
    });
    // Al cambiar el tipo, el motivo pasa al primero válido para ese tipo.
    this.form.controls.tipoMovimiento.valueChanges.subscribe((t) => {
      if (t) this.form.controls.motivo.setValue(MOTIVOS_POR_TIPO[t][0]);
    });
  }

  /** Una salida o merma no puede sacar más unidades de las que hay. Marca el error en "cantidad". */
  private validarStock(g: AbstractControl): ValidationErrors | null {
    const cantidad = g.get('cantidad');
    const p = this.productos?.().find((x) => x.id === g.get('productoId')?.value);
    const tipo = g.get('tipoMovimiento')?.value as TipoMovimiento;
    if (!cantidad || !p || !restaStock(tipo)) {
      if (cantidad?.hasError('stock')) {
        const { stock: _s, ...resto } = cantidad.errors ?? {};
        cantidad.setErrors(Object.keys(resto).length ? resto : null);
      }
      return null;
    }
    if (Number(cantidad.value) > p.stock) {
      cantidad.setErrors({ ...(cantidad.errors ?? {}), stock: `Solo hay ${p.stock} unidades en stock` });
    } else if (cantidad.hasError('stock')) {
      const { stock: _s, ...resto } = cantidad.errors ?? {};
      cantidad.setErrors(Object.keys(resto).length ? resto : null);
    }
    return null;
  }

  guardar(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.service
      .registrar({
        productoId: v.productoId as number,
        tipoMovimiento: v.tipoMovimiento as TipoMovimiento,
        motivo: v.motivo as MotivoMovimiento,
        cantidad: Number(v.cantidad),
        observaciones: v.observaciones?.trim() || null,
      })
      .subscribe({
        next: (m) => {
          this.saving.set(false);
          this.toast.success(`Movimiento registrado: ${m.productoNombre} queda con ${m.stockNuevo} unidades`);
          this.saved.emit(m);
        },
        error: (e: unknown) => {
          this.saving.set(false);
          if (e instanceof ApiError) {
            applyServerErrors(this.form, e.errors);
            if (!e.errors) this.error.set(e.message);
          } else {
            this.error.set('No se pudo registrar el movimiento');
          }
        },
      });
  }
}
