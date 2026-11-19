import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../../core/http/api.types';
import { Opcion, Perfil, Usuario } from '../../shared/models/usuario';

/** Cuerpo de POST /usuarios/api/guardar (usuario/UsuarioRequest.java). Sin id = crear. */
export interface UsuarioRequest {
  id?: number;
  nombre: string;
  usuario: string;
  clave?: string;
  correo: string;
  estado: boolean;
  perfilId: number;
}

/** Cuerpo de POST /perfiles/api/guardar (perfil/PerfilRequest.java). */
export interface PerfilRequest {
  id?: number;
  nombre: string;
  descripcion: string | null;
  estado?: boolean;
  opciones: number[];
}

export interface ListaUsuarios {
  usuarios: Usuario[];
  /** Id del usuario logueado: no puede eliminarse ni desactivarse a sí mismo. */
  actualId: number | null;
}

/** Consume /usuarios/api/** y /perfiles/api/** (gestión de usuarios y roles). */
@Injectable({ providedIn: 'root' })
export class SeguridadService {
  private readonly http = inject(HttpClient);

  // ---------- Usuarios ----------
  listarUsuarios(): Observable<ListaUsuarios> {
    return this.http
      .get<ApiEnvelope<Usuario[]> & { currentUserId?: number }>('/usuarios/api/listar')
      .pipe(map((r) => ({ usuarios: r.data ?? [], actualId: r.currentUserId ?? null })));
  }

  perfilesActivos(): Observable<Perfil[]> {
    return this.http.get<ApiEnvelope<Perfil[]>>('/usuarios/api/perfiles').pipe(map((r) => r.data ?? []));
  }

  guardarUsuario(req: UsuarioRequest): Observable<Usuario> {
    return this.http
      .post<ApiEnvelope & { usuario: Usuario }>('/usuarios/api/guardar', req)
      .pipe(map((r) => r.usuario));
  }

  cambiarEstadoUsuario(id: number): Observable<Usuario> {
    return this.http
      .post<ApiEnvelope & { usuario: Usuario }>(`/usuarios/api/cambiar-estado/${id}`, {})
      .pipe(map((r) => r.usuario));
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`/usuarios/api/eliminar/${id}`).pipe(map(() => undefined));
  }

  // ---------- Perfiles (roles) ----------
  listarPerfiles(): Observable<Perfil[]> {
    return this.http.get<ApiEnvelope<Perfil[]>>('/perfiles/api/listar').pipe(map((r) => r.data ?? []));
  }

  opciones(): Observable<Opcion[]> {
    return this.http.get<ApiEnvelope<Opcion[]>>('/perfiles/api/opciones').pipe(map((r) => r.data ?? []));
  }

  guardarPerfil(req: PerfilRequest): Observable<Perfil> {
    return this.http.post<ApiEnvelope & { perfil: Perfil }>('/perfiles/api/guardar', req).pipe(map((r) => r.perfil));
  }

  cambiarEstadoPerfil(id: number): Observable<void> {
    return this.http.post<ApiEnvelope>(`/perfiles/api/cambiar-estado/${id}`, {}).pipe(map(() => undefined));
  }

  eliminarPerfil(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`/perfiles/api/eliminar/${id}`).pipe(map(() => undefined));
  }
}
