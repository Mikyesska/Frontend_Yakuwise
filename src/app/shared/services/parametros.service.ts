import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateParametroRequest, GetParametrosParams, ParametroResponse, ParametrosListResponse } from '../interfaces/parametros-interface';

@Injectable({
  providedIn: 'root',
})

export class ParametrosService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getParametros(params: GetParametrosParams = {}): Observable<ParametrosListResponse> {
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

    if (params.id_unidad_medida !== undefined) {
      httpParams = httpParams.set('id_unidad_medida', params.id_unidad_medida.toString());
    }

    if (params.id_tipo_parametro !== undefined) {
      httpParams = httpParams.set('id_tipo_parametro', params.id_tipo_parametro.toString());
    }

    return this.http.get<ParametrosListResponse>(
      this.apiConfig.parametrosEndpoint(),
      { params: httpParams }
    );
  }

  getParametroById(id: number): Observable<ParametroResponse> {
    return this.http.get<ParametroResponse>(`${this.apiConfig.parametrosEndpoint()}${id}/`);
  }

  createParametro(parametroData: CreateParametroRequest): Observable<ParametroResponse> {
    return this.http.post<ParametroResponse>(this.apiConfig.parametrosEndpoint(), parametroData);
  }

  updateParametro(id: number, parametroData: Partial<CreateParametroRequest>): Observable<ParametroResponse> {
    return this.http.put<ParametroResponse>(`${this.apiConfig.parametrosEndpoint()}${id}/`, parametroData);
  }

  deleteParametro(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.parametrosEndpoint()}${id}/`);
  }
}
