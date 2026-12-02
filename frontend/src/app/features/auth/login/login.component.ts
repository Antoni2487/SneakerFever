import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/http/api-error';
import { nombreUsuario, sinEspaciosEnBlanco } from '../../../shared/forms/validators';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';

/**
 * A dónde ir después de iniciar sesión: la ruta que se pidió antes del login, salvo que
 * sea una página de error o el propio login (volver ahí no tiene sentido).
 */
export function destinoTrasLogin(redirect: string | undefined, inicial: string): string {
  const ruta = (redirect ?? '').split('?')[0];
  if (!ruta || !ruta.startsWith('/') || ruta.startsWith('//') || ['/403', '/login', '/404'].includes(ruta)) return inicial;
  return redirect as string;
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Ruta a la que volver tras iniciar sesión (?redirect=, lo pone authGuard). */
  readonly redirect = input<string>();

  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly verClave = signal(false);
  /** Aviso de Bloq Mayús mientras se escribe la contraseña. */
  protected readonly mayus = signal(false);

  detectarMayus(e: Event): void {
    if (e instanceof KeyboardEvent && typeof e.getModifierState === 'function') {
      this.mayus.set(e.getModifierState('CapsLock'));
    }
  }

  protected readonly form = inject(FormBuilder).nonNullable.group({
    usuario: ['', [Validators.required, sinEspaciosEnBlanco, nombreUsuario, Validators.maxLength(50)]],
    clave: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ingresar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    const { usuario, clave } = this.form.getRawValue();
    this.auth.login(usuario.trim(), clave).subscribe({
      next: () => {
        this.enviando.set(false);
        this.router.navigateByUrl(destinoTrasLogin(this.redirect(), this.auth.rutaInicial()));
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.error.set(e instanceof ApiError ? e.message : 'No se pudo iniciar sesión');
      },
    });
  }
}
