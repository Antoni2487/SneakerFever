import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, Pagina } from '../../core/http/api.types';
import { Categoria } from '../../shared/models/categoria';
import { Marca, Producto, ProductoRequest } from '../../shared/models/producto';

/** Consume /productos/api/** y las lecturas de apoyo de categorías y marcas activas. */
@Injectable({ providedIn: 'root' })
export class ProductoService {
  private readonly http = inject(HttpClient);
  private readonly base = '/productos/api';

  /** Página del servidor: GET /productos/api/pagina?page=&size=&q= */
  pagina(page: number, size: number, q = ''): Observable<Pagina<Producto>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<Pagina<Producto> & ApiEnvelope>(`${this.base}/pagina`, { params }).pipe(
      map((r) => ({ data: r.data, page: r.page, size: r.size, totalElements: r.totalElements, totalPages: r.totalPages })),
    );
  }

  crear(req: ProductoRequest): Observable<Producto> {
    return this.http.post<ApiEnvelope<Producto>>(`${this.base}/crear`, req).pipe(map((r) => r.data as Producto));
  }

  actualizar(id: number, req: ProductoRequest): Observable<Producto> {
    return this.http
      .put<ApiEnvelope<Producto>>(`${this.base}/actualizar/${id}`, req)
      .pipe(map((r) => r.data as Producto));
  }

  cambiarEstado(id: number): Observable<Producto> {
    return this.http
      .put<ApiEnvelope<Producto>>(`${this.base}/cambiar-estado/${id}`, {})
      .pipe(map((r) => r.data as Producto));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<ApiEnvelope>(`${this.base}/eliminar/${id}`).pipe(map(() => undefined));
  }

  categoriasActivas(): Observable<Categoria[]> {
    return this.http.get<ApiEnvelope<Categoria[]>>('/categorias/api/activas').pipe(map((r) => r.data ?? []));
  }

  marcasActivas(): Observable<Marca[]> {
    return this.http.get<ApiEnvelope<Marca[]>>('/marcas/api/activas').pipe(map((r) => r.data ?? []));
  }
}
