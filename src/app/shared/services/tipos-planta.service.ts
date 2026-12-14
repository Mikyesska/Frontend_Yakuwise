import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateTipoPlantaRequest, GetTiposPlantaParams, TipoPlantaResponse, TiposPlantaListResponse } from '../interfaces/tipos-planta-interface';

@Injectable({
  providedIn: 'root',
})

export class TiposPlantaService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getTiposPlanta(params: GetTiposPlantaParams = {}): Observable<TiposPlantaListResponse> {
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

    return this.http.get<TiposPlantaListResponse>(
      this.apiConfig.tiposPlantaEndpoint(),
      { params: httpParams }
    );
  }

  getTipoPlantaById(id: number): Observable<TipoPlantaResponse> {
    return this.http.get<TipoPlantaResponse>(`${this.apiConfig.tiposPlantaEndpoint()}${id}/`);
  }

  createTipoPlanta(tipoPlantaData: CreateTipoPlantaRequest): Observable<TipoPlantaResponse> {
    return this.http.post<TipoPlantaResponse>(this.apiConfig.tiposPlantaEndpoint(), tipoPlantaData);
  }

  updateTipoPlanta(id: number, tipoPlantaData: Partial<CreateTipoPlantaRequest>): Observable<TipoPlantaResponse> {
    return this.http.put<TipoPlantaResponse>(`${this.apiConfig.tiposPlantaEndpoint()}${id}/`, tipoPlantaData);
  }

  deleteTipoPlanta(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.tiposPlantaEndpoint()}${id}/`);
  }
}
