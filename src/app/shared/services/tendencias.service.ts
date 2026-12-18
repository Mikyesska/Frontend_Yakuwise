import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { Cumplimiento } from '../interfaces/cumplimiento-interface';
import { Tendencias } from '../interfaces/tendencias-interface';

@Injectable({
  providedIn: 'root',
})

export class TendenciasService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  /** Series de la planta entre dos fechas (formato YYYY-MM-DD, ambas incluidas). */
  getTendencias(idPlanta: number, desde: string, hasta: string): Observable<Tendencias> {
    const params = new HttpParams().set('planta', idPlanta).set('desde', desde).set('hasta', hasta);
    return this.http.get<Tendencias>(this.apiConfig.tendenciasEndpoint(), { params });
  }

  /** El mismo reporte en Excel (.xlsx), con la tabla y el gráfico de cada parámetro. */
  getExcel(idPlanta: number, desde: string, hasta: string, idPunto: number | null): Observable<Blob> {
    let params = new HttpParams().set('planta', idPlanta).set('desde', desde).set('hasta', hasta);
    if (idPunto !== null) params = params.set('punto', idPunto);
    return this.http.get(`${this.apiConfig.tendenciasEndpoint()}excel/`, { params, responseType: 'blob' });
  }

  /** Cumplimiento consolidado de todos los proyectos y plantas que ve el usuario. */
  getCumplimiento(desde: string, hasta: string): Observable<Cumplimiento> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta);
    return this.http.get<Cumplimiento>(this.apiConfig.cumplimientoEndpoint(), { params });
  }
}
