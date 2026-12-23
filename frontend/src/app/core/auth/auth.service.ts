import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap } from 'rxjs';
import { ApiEnvelope } from '../http/api.types';
import { Opcion, Usuario } from '../../shared/models/usuario';

/**
 * Módulos del panel ya implementados en Angular: permiso → ruta de la SPA.
 * El menú se arma por permiso (estable) y no por la ruta guardada en la BD,
 * que en algunos módulos viene como "/usuarios/listar" del panel anterior.
 */
export const MODULOS_IMPLEMENTADOS: Record<string, string> = {
  DASHBOARD: '/dashboard',
  CATEGORIAS: '/categorias',
  MARCAS: '/marcas',
  PRODUCTOS: '/productos',
  CLIENTES: '/clientes',
  VENTAS: '/ventas',
  INVENTARIO: '/inventario',
  USUARIOS: '/usuarios',
  PERFILES: '/perfiles',
};

interface RespuestaToken extends ApiEnvelope {
  accessToken?: string;
  usuario?: Usuario;
}

/**
 * Estado de la sesión. El access token vive solo en memoria (signal), nunca en
 * localStorage: un XSS no puede leerlo. Al recargar la página se pierde a
 * propósito y se recupera con el refresh token, que viaja en una cookie httpOnly.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _usuario = signal<Usuario | null>(null);
  private readonly _accessToken = signal<string | null>(null);
  readonly usuario = this._usuario.asReadonly();
  readonly accessToken = this._accessToken.asReadonly();

  /** Refresh en curso: las peticiones que reciben 401 a la vez esperan este mismo. */
  private refreshEnCurso: Observable<string | null> | null = null;

  establecerSesion(token: string, usuario: Usuario): void {
    this._accessToken.set(token);
    this._usuario.set(usuario);
  }

  limpiarSesion(): void {
    this._accessToken.set(null);
    this._usuario.set(null);
  }

  /** Al arrancar la app: si la cookie de refresh sigue vigente, recupera la sesión. */
  async bootstrap(): Promise<void> {
    const token = await firstValueFrom(this.refresh());
    if (!token) return;
    try {
      const res = await firstValueFrom(this.http.get<RespuestaToken>('/api/auth/me'));
      if (res.usuario) this._usuario.set(res.usuario);
    } catch {
      this.limpiarSesion();
    }
  }

  login(usuario: string, clave: string): Observable<Usuario> {
    return this.http
      .post<RespuestaToken>('/api/auth/login', { usuario, clave }, { withCredentials: true })
      .pipe(
        map((res) => {
          if (!res.accessToken || !res.usuario) throw new Error('Respuesta de login incompleta');
          this.establecerSesion(res.accessToken, res.usuario);
          return res.usuario;
        }),
      );
  }

  /** Revoca los tokens en el servidor; la sesión local se limpia aunque falle. */
  logout(): Observable<void> {
    return this.http.post('/api/auth/logout', null, { withCredentials: true }).pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
      finalize(() => this.limpiarSesion()),
    );
  }

  /** Cambia la cookie de refresh por un access token nuevo; `null` si ya no hay sesión. */
  refresh(): Observable<string | null> {
    if (!this.refreshEnCurso) {
      this.refreshEnCurso = this.http
        .post<RespuestaToken>('/api/auth/refresh', null, { withCredentials: true })
        .pipe(
          map((res) => res.accessToken ?? null),
          catchError(() => of(null)),
          tap((token) => this._accessToken.set(token)),
          finalize(() => (this.refreshEnCurso = null)),
          shareReplay(1),
        );
    }
    return this.refreshEnCurso;
  }

  tienePermiso(codigo: string): boolean {
    return this.opciones().some((o) => o.permiso === codigo);
  }

  opcionesMenu(): Opcion[] {
    return this.opciones()
      .filter((o) => !!o.permiso && o.permiso in MODULOS_IMPLEMENTADOS)
      .map((o) => ({ ...o, ruta: MODULOS_IMPLEMENTADOS[o.permiso as string] }));
  }

  rutaInicial(): string {
    return this.opcionesMenu()[0]?.ruta ?? '/403';
  }

  private opciones(): Opcion[] {
    return this._usuario()?.perfil?.opciones ?? [];
  }
}
