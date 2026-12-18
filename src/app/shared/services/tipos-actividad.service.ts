import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { GetTiposActividadParams, TipoActividadData, TipoActividadResponse, TiposActividadListResponse } from '../interfaces/actividades-interface';
import { aParametros } from './parametros-http';

@Injectable({
  providedIn: 'root',
})

export class TiposActividadService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getTiposActividad(params: GetTiposActividadParams = {}): Observable<TiposActividadListResponse> {
    return this.http.get<TiposActividadListResponse>(this.apiConfig.tiposActividadEndpoint(), { params: aParametros(params) });
  }

  createTipoActividad(data: TipoActividadData): Observable<TipoActividadResponse> {
    return this.http.post<TipoActividadResponse>(this.apiConfig.tiposActividadEndpoint(), data);
  }

  updateTipoActividad(id: number, data: TipoActividadData): Observable<TipoActividadResponse> {
    return this.http.put<TipoActividadResponse>(`${this.apiConfig.tiposActividadEndpoint()}${id}/`, data);
  }

  deleteTipoActividad(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.tiposActividadEndpoint()}${id}/`);
  }
}
