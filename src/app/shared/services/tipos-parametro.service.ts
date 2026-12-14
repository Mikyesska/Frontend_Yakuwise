import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateTipoParametroRequest, GetTiposParametroParams, TipoParametroResponse, TiposParametroListResponse } from '../interfaces/tipos-parametro-interface';

@Injectable({
  providedIn: 'root',
})

export class TiposParametroService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getTiposParametro(params: GetTiposParametroParams = {}): Observable<TiposParametroListResponse> {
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

    return this.http.get<TiposParametroListResponse>(
      this.apiConfig.tiposParametroEndpoint(),
      { params: httpParams }
    );
  }

  getTipoParametroById(id: number): Observable<TipoParametroResponse> {
    return this.http.get<TipoParametroResponse>(`${this.apiConfig.tiposParametroEndpoint()}${id}/`);
  }

  createTipoParametro(tipoParametroData: CreateTipoParametroRequest): Observable<TipoParametroResponse> {
    return this.http.post<TipoParametroResponse>(this.apiConfig.tiposParametroEndpoint(), tipoParametroData);
  }

  updateTipoParametro(id: number, tipoParametroData: Partial<CreateTipoParametroRequest>): Observable<TipoParametroResponse> {
    return this.http.put<TipoParametroResponse>(`${this.apiConfig.tiposParametroEndpoint()}${id}/`, tipoParametroData);
  }

  deleteTipoParametro(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.tiposParametroEndpoint()}${id}/`);
  }
}
