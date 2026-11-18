import { Component, input, output } from '@angular/core';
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
        <i class="bi bi-person-circle"></i>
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
  readonly menuToggle = output<void>();
  readonly logout = output<void>();
}
