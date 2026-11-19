import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { entero, maxDecimales, sinEspaciosEnBlanco, urlImagen } from '../../../shared/forms/validators';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { Categoria } from '../../../shared/models/categoria';
import { Genero, Marca, Producto, ProductoRequest } from '../../../shared/models/producto';
import { ProductoService } from '../producto.service';

/**
 * Crear/editar producto en un modal. Las listas de categorías y marcas activas
 * llegan por input desde la página (se cargan una sola vez).
 */
@Component({
  selector: 'app-producto-form',
  imports: [ReactiveFormsModule, ModalComponent, FieldErrorComponent],
  templateUrl: './producto-form.component.html',
})
export class ProductoFormComponent {
  private readonly service = inject(ProductoService);
  private readonly toast = inject(ToastService);

  readonly producto = input<Producto | null>(null);
  readonly open = input(false);
  readonly categorias = input<Categoria[]>([]);
  readonly marcas = input<Marca[]>([]);
  readonly saved = output<Producto>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).group({
    nombre: ['', [Validators.required, sinEspaciosEnBlanco, Validators.minLength(2), Validators.maxLength(200)]],
    descripcion: ['', [Validators.maxLength(1000)]],
    imagen: ['', [Validators.maxLength(500), urlImagen]],
    precio: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(99999.99), maxDecimales(2)]],
    descuento: [null as number | null, [Validators.min(0), Validators.max(100), maxDecimales(2)]],
    stock: [0 as number | null, [Validators.required, Validators.min(0), entero]],
    stockMinimo: [5 as number | null, [Validators.required, Validators.min(0), entero]],
    genero: ['' as Genero | '', [Validators.required]],
    categoryId: [null as number | null, [Validators.required]],
    brandId: [null as number | null, [Validators.required]],
    destacado: [false],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const p = this.producto();
      this.form.reset({
        nombre: p?.nombre ?? '',
        descripcion: p?.descripcion ?? '',
        imagen: p?.imagen ?? '',
        precio: p?.precio ?? null,
        descuento: p?.descuento ?? null,
        stock: p?.stock ?? 0,
        stockMinimo: p?.stockMinimo ?? 5,
        genero: p?.genero ?? '',
        categoryId: p?.category?.id ?? null,
        brandId: p?.brand?.id ?? null,
        destacado: !!p?.destacado,
      });
      this.error.set(null);
    });
  }

  guardar(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const req: ProductoRequest = {
      nombre: (v.nombre ?? '').trim(),
      descripcion: v.descripcion?.trim() || null,
      imagen: v.imagen?.trim() || null,
      precio: Number(v.precio),
      descuento: v.descuento === null || (v.descuento as unknown) === '' ? null : Number(v.descuento),
      destacado: !!v.destacado,
      stock: Number(v.stock),
      stockMinimo: Number(v.stockMinimo),
      genero: v.genero as Genero,
      categoryId: Number(v.categoryId),
      brandId: Number(v.brandId),
    };
    const actual = this.producto();
    const peticion = actual ? this.service.actualizar(actual.id, req) : this.service.crear(req);

    this.saving.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: (guardado) => {
        this.saving.set(false);
        this.toast.success(actual ? 'Producto actualizado' : 'Producto creado');
        this.saved.emit(guardado);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        if (!(e instanceof ApiError)) {
          this.error.set('No se pudo guardar el producto');
          return;
        }
        if (e.errors) {
          applyServerErrors(this.form, e.errors);
        } else if (/existe.*nombre/i.test(e.message)) {
          applyServerErrors(this.form, { nombre: e.message });
        } else {
          this.error.set(e.message);
        }
      },
    });
  }
}
