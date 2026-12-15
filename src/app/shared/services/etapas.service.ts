import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateEtapaRequest, GetEtapasParams, EtapaResponse, EtapasListResponse } from '../interfaces/etapas-interface';

@Injectable({
  providedIn: 'root',
})

export class EtapasService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getEtapas(params: GetEtapasParams = {}): Observable<EtapasListResponse> {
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

    if (params.id_planta !== undefined) {
      httpParams = httpParams.set('id_planta', params.id_planta.toString());
    }

    return this.http.get<EtapasListResponse>(
      this.apiConfig.etapasEndpoint(),
      { params: httpParams }
    );
  }

  getEtapaById(id: number): Observable<EtapaResponse> {
    return this.http.get<EtapaResponse>(`${this.apiConfig.etapasEndpoint()}${id}/`);
  }

  createEtapa(etapaData: CreateEtapaRequest): Observable<EtapaResponse> {
    return this.http.post<EtapaResponse>(this.apiConfig.etapasEndpoint(), etapaData);
  }

  updateEtapa(id: number, etapaData: Partial<CreateEtapaRequest>): Observable<EtapaResponse> {
    return this.http.put<EtapaResponse>(`${this.apiConfig.etapasEndpoint()}${id}/`, etapaData);
  }

  deleteEtapa(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.etapasEndpoint()}${id}/`);
  }
}
