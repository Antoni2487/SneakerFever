import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../../core/http/api.types';
import { Marca, MarcaRequest } from '../../shared/models/marca';

/** Consume /marcas/api/** del backend. Los errores llegan ya como ApiError (errorInterceptor). */
@Injectable({ providedIn: 'root' })
export class MarcaService {
  private readonly http = inject(HttpClient);
  private readonly base = '/marcas/api';

  listar(): Observable<Marca[]> {
    return this.http.get<ApiEnvelope<Marca[]>>(`${this.base}/listar`).pipe(map((r) => r.data ?? []));
  }

  activas(): Observable<Marca[]> {
    return this.http.get<ApiEnvelope<Marca[]>>(`${this.base}/activas`).pipe(map((r) => r.data ?? []));
  }

  crear(req: MarcaRequest): Observable<Marca> {
    return this.http.post<ApiEnvelope<Marca>>(`${this.base}/crear`, req).pipe(map((r) => r.data as Marca));
  }

  actualizar(id: number, req: MarcaRequest): Observable<Marca> {
    return this.http
      .put<ApiEnvelope<Marca>>(`${this.base}/actualizar/${id}`, req)
      .pipe(map((r) => r.data as Marca));
  }

  cambiarEstado(id: number): Observable<Marca> {
    return this.http
      .put<ApiEnvelope<Marca>>(`${this.base}/cambiar-estado/${id}`, {})
      .pipe(map((r) => r.data as Marca));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`${this.base}/eliminar/${id}`).pipe(map(() => undefined));
  }
}
