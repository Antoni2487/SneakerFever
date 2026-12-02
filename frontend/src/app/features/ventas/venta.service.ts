import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, Pagina } from '../../core/http/api.types';
import {
  ClienteVenta,
  CrearVentaRequest,
  ProductoDisponible,
  TipoComprobante,
  Venta,
} from '../../shared/models/venta';

/** Consume /ventas/api/** y las lecturas de apoyo (clientes y productos disponibles). */
@Injectable({ providedIn: 'root' })
export class VentaService {
  private readonly http = inject(HttpClient);
  private readonly base = '/ventas/api';

  /** GET /ventas/api/pagina?page=&size=&q= */
  pagina(page: number, size: number, q = ''): Observable<Pagina<Venta>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<Pagina<Venta> & ApiEnvelope>(`${this.base}/pagina`, { params }).pipe(
      map((r) => ({ data: r.data, page: r.page, size: r.size, totalElements: r.totalElements, totalPages: r.totalPages })),
    );
  }

  /** GET /ventas/api/{id} (incluye los detalles). */
  obtener(id: number): Observable<Venta> {
    return this.http.get<ApiEnvelope<Venta>>(`${this.base}/${id}`).pipe(map((r) => r.data as Venta));
  }

  /** POST /ventas/api/crear: registra la venta y descuenta stock en el servidor. */
  crear(req: CrearVentaRequest): Observable<Venta> {
    return this.http.post<ApiEnvelope<Venta>>(`${this.base}/crear`, req).pipe(map((r) => r.data as Venta));
  }

  /** PUT /ventas/api/anular/{id}: anula y devuelve el stock. */
  anular(id: number): Observable<Venta> {
    return this.http.put<ApiEnvelope<Venta>>(`${this.base}/anular/${id}`, {}).pipe(map((r) => r.data as Venta));
  }

  /** Serie activa del tipo de comprobante; null si no hay ninguna configurada. */
  serieActiva(tipo: TipoComprobante): Observable<string | null> {
    const params = new HttpParams().set('tipo_comprobante', tipo);
    return this.http
      .get<ApiEnvelope<{ serie: string; numero_actual: number }>>(`${this.base}/series/activas`, { params })
      .pipe(map((r) => (r.success && r.data ? r.data.serie : null)));
  }

  /** Productos activos con stock para el selector de la venta. */
  productosDisponibles(): Observable<ProductoDisponible[]> {
    return this.http.get<ProductoDisponible[]>('/productos/api/listarDisponibles');
  }

  /** Cliente ya registrado por DNI/RUC (404 si no existe). */
  buscarCliente(documento: string): Observable<ClienteVenta> {
    return this.http
      .get<ApiEnvelope<{ id: number; nombre: string; documento: string }>>(`/clientes/api/documento/${documento}`)
      .pipe(map((r) => ({ id: r.data!.id, nombre: r.data!.nombre, documento: r.data!.documento })));
  }

  /** Consulta RENIEC/SUNAT; el backend crea el cliente al registrar la venta. */
  consultarDocumento(documento: string): Observable<ClienteVenta> {
    return this.http
      .get<ApiEnvelope>(`/clientes/api/consultar-documento/${documento}`)
      .pipe(map((r) => ({ id: null, nombre: String(r['nombre'] ?? ''), documento })));
  }
}
