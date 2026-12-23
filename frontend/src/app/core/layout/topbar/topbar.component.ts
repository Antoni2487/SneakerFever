import { Component, computed, input, output } from '@angular/core';
import { Usuario } from '../../../shared/models/usuario';

/** Barra superior. Muestra el usuario (input) y avisa acciones al Shell (output). */
@Component({
  selector: 'app-topbar',
  template: `
    <header class="topbar">
      <button type="button" class="menu" aria-label="Abrir menú" (click)="menuToggle.emit()">
        <i class="bi bi-list"></i>
      </button>
      <div class="usuario">
        <span class="avatar" aria-hidden="true">{{ iniciales() }}</span>
        <div>
          <strong>{{ usuario()?.nombre }}</strong>
          <small>{{ usuario()?.perfil?.nombre }}</small>
        </div>
      </div>
      <button type="button" class="btn btn-ghost" (click)="logout.emit()">
        <i class="bi bi-box-arrow-right"></i> Salir
      </button>
    </header>
  `,
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  readonly usuario = input<Usuario | null>(null);

  /** "Ana Demo" → "AD": avatar sin depender de una foto. */
  readonly iniciales = computed(() =>
    (this.usuario()?.nombre ?? '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join(''),
  );
  readonly menuToggle = output<void>();
  readonly logout = output<void>();
}
