import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { authGuard } from './core/auth/auth.guard';
import { invitadoGuard } from './core/auth/invitado.guard';
import { permisoGuard } from './core/auth/permiso.guard';
import { ShellComponent } from './core/layout/shell/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión · SneakerFever',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        // Esta redirección corre antes que authGuard: sin sesión aún no hay módulos y
        // rutaInicial() daría /403, que luego quedaba guardado como ?redirect= del login.
        redirectTo: () => {
          const auth = inject(AuthService);
          return auth.usuario() ? auth.rutaInicial() : '/login';
        },
      },
      {
        path: 'dashboard',
        canActivate: [permisoGuard],
        data: { permiso: 'DASHBOARD' },
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'categorias',
        canActivate: [permisoGuard],
        data: { permiso: 'CATEGORIAS' },
        loadChildren: () => import('./features/categorias/categorias.routes').then((m) => m.CATEGORIAS_ROUTES),
      },
      {
        path: 'productos',
        canActivate: [permisoGuard],
        data: { permiso: 'PRODUCTOS' },
        loadChildren: () => import('./features/productos/productos.routes').then((m) => m.PRODUCTOS_ROUTES),
      },
      {
        path: 'marcas',
        canActivate: [permisoGuard],
        data: { permiso: 'MARCAS' },
        loadChildren: () => import('./features/marcas/marcas.routes').then((m) => m.MARCAS_ROUTES),
      },
      {
        path: 'clientes',
        canActivate: [permisoGuard],
        data: { permiso: 'CLIENTES' },
        loadChildren: () => import('./features/clientes/clientes.routes').then((m) => m.CLIENTES_ROUTES),
      },
      {
        path: 'ventas',
        canActivate: [permisoGuard],
        data: { permiso: 'VENTAS' },
        loadChildren: () => import('./features/ventas/ventas.routes').then((m) => m.VENTAS_ROUTES),
      },
      {
        path: 'inventario',
        canActivate: [permisoGuard],
        data: { permiso: 'INVENTARIO' },
        loadChildren: () => import('./features/inventario/inventario.routes').then((m) => m.INVENTARIO_ROUTES),
      },
      {
        path: 'usuarios',
        canActivate: [permisoGuard],
        data: { permiso: 'USUARIOS' },
        loadChildren: () => import('./features/seguridad/seguridad.routes').then((m) => m.USUARIOS_ROUTES),
      },
      {
        path: 'perfiles',
        canActivate: [permisoGuard],
        data: { permiso: 'PERFILES' },
        loadChildren: () => import('./features/seguridad/seguridad.routes').then((m) => m.PERFILES_ROUTES),
      },
      {
        path: '403',
        title: 'Acceso restringido · SneakerFever',
        loadComponent: () => import('./features/errors/forbidden/forbidden.component').then((m) => m.ForbiddenComponent),
      },
    ],
  },
  {
    path: '**',
    title: 'No encontrado · SneakerFever',
    loadComponent: () => import('./features/errors/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
