import { Component } from '@angular/core';

@Component({
  selector: 'app-forbidden',
  template: `
    <section class="estado card">
      <i class="bi bi-shield-lock"></i>
      <h1>403 · Acceso restringido</h1>
      <p>Tu perfil no tiene permiso para ver esta sección. Pide acceso a un administrador.</p>
    </section>
  `,
  styleUrl: '../estado.scss',
})
export class ForbiddenComponent {}
