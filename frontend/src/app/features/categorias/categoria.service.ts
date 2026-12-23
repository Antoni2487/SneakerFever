import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../../core/http/api.types';
import { Categoria, CategoriaRequest } from '../../shared/models/categoria';

/** Consume /categorias/api/** del backend. Los errores llegan ya como ApiError (errorInterceptor). */
@Injectable({ providedIn: 'root' })
export class CategoriaService {
  private readonly http = inject(HttpClient);
  private readonly base = '/categorias/api';

  listar(): Observable<Categoria[]> {
    return this.http.get<ApiEnvelope<Categoria[]>>(`${this.base}/listar`).pipe(map((r) => r.data ?? []));
  }

  activas(): Observable<Categoria[]> {
    return this.http.get<ApiEnvelope<Categoria[]>>(`${this.base}/activas`).pipe(map((r) => r.data ?? []));
  }

  crear(req: CategoriaRequest): Observable<Categoria> {
    return this.http.post<ApiEnvelope<Categoria>>(`${this.base}/crear`, req).pipe(map((r) => r.data as Categoria));
  }

  actualizar(id: number, req: CategoriaRequest): Observable<Categoria> {
    return this.http
      .put<ApiEnvelope<Categoria>>(`${this.base}/actualizar/${id}`, req)
      .pipe(map((r) => r.data as Categoria));
  }

  cambiarEstado(id: number): Observable<Categoria> {
    return this.http
      .put<ApiEnvelope<Categoria>>(`${this.base}/cambiar-estado/${id}`, {})
      .pipe(map((r) => r.data as Categoria));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`${this.base}/eliminar/${id}`).pipe(map(() => undefined));
  }
}
