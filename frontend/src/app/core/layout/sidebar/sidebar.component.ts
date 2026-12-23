import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Opcion } from '../../../shared/models/usuario';

/** Menú lateral. Recibe las opciones permitidas del perfil desde el Shell (input). */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar" [class.abierto]="abierto()">
      <div class="marca">
        <span class="sello" aria-hidden="true"><i class="bi bi-lightning-charge-fill"></i></span>
        <span class="nombre">Sneaker<b>Fever</b></span>
      </div>
      <nav>
        <p class="titulo">Panel de gestión</p>
        @for (op of opciones(); track op.id) {
          <a [routerLink]="op.ruta" routerLinkActive="activo" (click)="navegado.emit()">
            <i class="bi" [class]="'bi ' + icono(op.icono)"></i>
            {{ op.nombre }}
          </a>
        } @empty {
          <p class="vacio">Tu perfil no tiene módulos asignados.</p>
        }
      </nav>
    </aside>
  `,
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly opciones = input.required<Opcion[]>();
  readonly abierto = input(false);
  /** Avisa que se eligió una opción, para cerrar el menú en móvil. */
  readonly navegado = output<void>();

  /** La BD guarda el ícono como "grid" o "bi-grid"; ambos se normalizan a "bi-grid". */
  icono(nombre: string | null): string {
    if (!nombre) return 'bi-circle';
    return nombre.startsWith('bi-') ? nombre : `bi-${nombre}`;
  }
}
