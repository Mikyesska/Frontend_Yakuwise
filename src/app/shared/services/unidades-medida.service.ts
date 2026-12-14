import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateUnidadMedidaRequest, GetUnidadesMedidaParams, UnidadMedidaResponse, UnidadesMedidaListResponse } from '../interfaces/unidades-medida-interface';

@Injectable({
  providedIn: 'root',
})

export class UnidadesMedidaService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getUnidadesMedida(params: GetUnidadesMedidaParams = {}): Observable<UnidadesMedidaListResponse> {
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

    return this.http.get<UnidadesMedidaListResponse>(
      this.apiConfig.unidadesMedidaEndpoint(),
      { params: httpParams }
    );
  }

  getUnidadMedidaById(id: number): Observable<UnidadMedidaResponse> {
    return this.http.get<UnidadMedidaResponse>(`${this.apiConfig.unidadesMedidaEndpoint()}${id}/`);
  }

  createUnidadMedida(unidadMedidaData: CreateUnidadMedidaRequest): Observable<UnidadMedidaResponse> {
    return this.http.post<UnidadMedidaResponse>(this.apiConfig.unidadesMedidaEndpoint(), unidadMedidaData);
  }

  updateUnidadMedida(id: number, unidadMedidaData: Partial<CreateUnidadMedidaRequest>): Observable<UnidadMedidaResponse> {
    return this.http.put<UnidadMedidaResponse>(`${this.apiConfig.unidadesMedidaEndpoint()}${id}/`, unidadMedidaData);
  }

  deleteUnidadMedida(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.unidadesMedidaEndpoint()}${id}/`);
  }
}
