import { Routes } from '@angular/router';
import { PerfilesPageComponent } from './perfiles-page/perfiles-page.component';
import { UsuariosPageComponent } from './usuarios-page/usuarios-page.component';

export const USUARIOS_ROUTES: Routes = [{ path: '', title: 'Usuarios · SneakerFever', component: UsuariosPageComponent }];
export const PERFILES_ROUTES: Routes = [{ path: '', title: 'Perfiles · SneakerFever', component: PerfilesPageComponent }];
