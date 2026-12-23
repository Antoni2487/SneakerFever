import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../../core/http/api.types';
import { Movimiento, RegistrarMovimientoRequest } from '../../shared/models/inventario';
import { Producto } from '../../shared/models/producto';

/** Consume /inventario/api/** (kardex) y la lista de productos para elegir. */
@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly base = '/inventario/api';

  ultimos(): Observable<Movimiento[]> {
    return this.http.get<ApiEnvelope<Movimiento[]>>(`${this.base}/ultimos`).pipe(map((r) => r.data ?? []));
  }

  kardex(productoId: number): Observable<Movimiento[]> {
    return this.http.get<ApiEnvelope<Movimiento[]>>(`${this.base}/kardex/${productoId}`).pipe(map((r) => r.data ?? []));
  }

  /** POST /inventario/api/registrar: el backend actualiza el stock y deja el movimiento en el kardex. */
  registrar(req: RegistrarMovimientoRequest): Observable<Movimiento> {
    return this.http.post<ApiEnvelope<Movimiento>>(`${this.base}/registrar`, req).pipe(map((r) => r.data as Movimiento));
  }

  productos(): Observable<Producto[]> {
    return this.http.get<ApiEnvelope<Producto[]>>('/productos/api/listar').pipe(map((r) => r.data ?? []));
  }
}
