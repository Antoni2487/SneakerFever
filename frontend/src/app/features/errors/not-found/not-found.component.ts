import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <main class="pagina">
      <section class="estado card">
        <i class="bi bi-signpost-split"></i>
        <h1>404 · Página no encontrada</h1>
        <p>La dirección que buscas no existe.</p>
        <a routerLink="/" class="btn btn-primary">Volver al inicio</a>
      </section>
    </main>
  `,
  styleUrl: '../estado.scss',
})
export class NotFoundComponent {}
