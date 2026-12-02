import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

/**
 * Estructura del panel: sidebar + topbar + contenido. Coordina a sus hijos:
 * les pasa datos por input y reacciona a sus output (abrir menú, cerrar sesión).
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <app-sidebar [opciones]="auth.opcionesMenu()" [abierto]="menuAbierto()" (navegado)="menuAbierto.set(false)" />
    @if (menuAbierto()) {
      <div class="velo" (click)="menuAbierto.set(false)"></div>
    }
    <div class="principal">
      <app-topbar [usuario]="auth.usuario()" (menuToggle)="menuAbierto.set(!menuAbierto())" (logout)="salir()" />
      <main class="contenido"><router-outlet /></main>
    </div>
  `,
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly menuAbierto = signal(false);

  salir(): void {
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
  }
}
