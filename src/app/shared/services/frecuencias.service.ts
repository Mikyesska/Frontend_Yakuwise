import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateFrecuenciaRequest, GetFrecuenciasParams, FrecuenciaResponse, FrecuenciasListResponse } from '../interfaces/frecuencias-interface';

@Injectable({
  providedIn: 'root',
})

export class FrecuenciasService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getFrecuencias(params: GetFrecuenciasParams = {}): Observable<FrecuenciasListResponse> {
    let httpParams = new HttpParams();

    if (params.search) {
      httpParams = httpParams.set('search', params.search);
    }

    if (params.ordering) {
      httpParams = httpParams.set('ordering', params.ordering);
    }

    if (params.page) {
      httpParams = httpParams.set('page', params.page.toString());
    }

    if (params.page_size) {
      httpParams = httpParams.set('page_size', params.page_size.toString());
    }

    if (params.estado !== undefined) {
      httpParams = httpParams.set('estado', params.estado.toString());
    }

    return this.http.get<FrecuenciasListResponse>(
      this.apiConfig.frecuenciasEndpoint(),
      { params: httpParams }
    );
  }

  getFrecuenciaById(id: number): Observable<FrecuenciaResponse> {
    return this.http.get<FrecuenciaResponse>(`${this.apiConfig.frecuenciasEndpoint()}${id}/`);
  }

  createFrecuencia(frecuenciaData: CreateFrecuenciaRequest): Observable<FrecuenciaResponse> {
    return this.http.post<FrecuenciaResponse>(this.apiConfig.frecuenciasEndpoint(), frecuenciaData);
  }

  updateFrecuencia(id: number, frecuenciaData: Partial<CreateFrecuenciaRequest>): Observable<FrecuenciaResponse> {
    return this.http.put<FrecuenciaResponse>(`${this.apiConfig.frecuenciasEndpoint()}${id}/`, frecuenciaData);
  }

  deleteFrecuencia(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.frecuenciasEndpoint()}${id}/`);
  }
}
