import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, Pagina } from '../../core/http/api.types';
import { Cliente, ClienteRequest } from '../../shared/models/cliente';

/** Consume /clientes/api/** del backend. */
@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly http = inject(HttpClient);
  private readonly base = '/clientes/api';

  /** GET /clientes/api/pagina?page=&size=&q= */
  pagina(page: number, size: number, q = ''): Observable<Pagina<Cliente>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<Pagina<Cliente> & ApiEnvelope>(`${this.base}/pagina`, { params }).pipe(
      map((r) => ({ data: r.data, page: r.page, size: r.size, totalElements: r.totalElements, totalPages: r.totalPages })),
    );
  }

  crear(req: ClienteRequest): Observable<Cliente> {
    return this.http.post<ApiEnvelope<Cliente>>(`${this.base}/crear`, req).pipe(map((r) => r.data as Cliente));
  }

  actualizar(id: number, req: ClienteRequest): Observable<Cliente> {
    return this.http.put<ApiEnvelope<Cliente>>(`${this.base}/actualizar/${id}`, req).pipe(map((r) => r.data as Cliente));
  }

  cambiarEstado(id: number): Observable<Cliente> {
    return this.http.put<ApiEnvelope<Cliente>>(`${this.base}/cambiar-estado/${id}`, {}).pipe(map((r) => r.data as Cliente));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`${this.base}/eliminar/${id}`).pipe(map(() => undefined));
  }

  /** Autocompleta el nombre desde RENIEC (DNI) o SUNAT (RUC). */
  consultarDocumento(documento: string): Observable<string> {
    return this.http
      .get<ApiEnvelope>(`${this.base}/consultar-documento/${documento}`)
      .pipe(map((r) => String(r['nombre'] ?? '')));
  }
}
