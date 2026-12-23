import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../../core/http/api.types';

/** Resumen de GET /admin/api/resumen (dashboard/DashboardController.java). */
export interface Resumen {
  totalUsuarios: number;
  stockBajo: number;
  clientes: { activos?: number; total?: number };
  productos: { activos?: number; total?: number };
  ventas: { ventasHoy?: number; ventasSemana?: number; ventasMes?: number; totalVentas?: number };
  creditos: { saldo_pendiente_total?: number; creditos_activos?: number };
}

export interface VentaPorDia {
  fecha: string;
  total: number;
  cantidad_ventas: number;
}

export interface ProductoMasVendido {
  producto_id: number;
  producto_nombre: string;
  cantidad_vendida: number;
  total_ingresos: number;
}

/** Indicadores del panel. El backend responde 200 con success=false si algo falla. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = '/admin/api';

  private datos<T>(r: ApiEnvelope<T>): T {
    if (!r.success) throw new Error(r.message ?? 'No se pudieron cargar los indicadores');
    return r.data as T;
  }

  resumen(): Observable<Resumen> {
    return this.http.get<ApiEnvelope<Resumen>>(`${this.base}/resumen`).pipe(map((r) => this.datos(r)));
  }

  tendencia(dias = 7): Observable<VentaPorDia[]> {
    const params = new HttpParams().set('dias', dias);
    return this.http
      .get<ApiEnvelope<VentaPorDia[]>>(`${this.base}/ventas-tendencia`, { params })
      .pipe(map((r) => this.datos(r) ?? []));
  }

  masVendidos(limite = 5): Observable<ProductoMasVendido[]> {
    const params = new HttpParams().set('limite', limite);
    return this.http
      .get<ApiEnvelope<ProductoMasVendido[]>>(`${this.base}/productos-mas-vendidos`, { params })
      .pipe(map((r) => this.datos(r) ?? []));
  }
}
