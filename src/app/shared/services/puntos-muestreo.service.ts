import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreatePuntoMuestreoRequest, GetPuntosMuestreoParams, PuntoMuestreoResponse, PuntosMuestreoListResponse, AsignarParametroRequest } from '../interfaces/puntos-muestreo-interface';

@Injectable({
  providedIn: 'root',
})

export class PuntosMuestreoService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getPuntosMuestreo(params: GetPuntosMuestreoParams = {}): Observable<PuntosMuestreoListResponse> {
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

    if (params.id_etapa !== undefined) {
      httpParams = httpParams.set('id_etapa', params.id_etapa.toString());
    }

    if (params.id_planta !== undefined) {
      httpParams = httpParams.set('id_etapa__id_planta', params.id_planta.toString());
    }

    return this.http.get<PuntosMuestreoListResponse>(
      this.apiConfig.puntosMuestreoEndpoint(),
      { params: httpParams }
    );
  }

  getPuntoMuestreoById(id: number): Observable<PuntoMuestreoResponse> {
    return this.http.get<PuntoMuestreoResponse>(`${this.apiConfig.puntosMuestreoEndpoint()}${id}/`);
  }

  createPuntoMuestreo(puntoMuestreoData: CreatePuntoMuestreoRequest): Observable<PuntoMuestreoResponse> {
    return this.http.post<PuntoMuestreoResponse>(this.apiConfig.puntosMuestreoEndpoint(), puntoMuestreoData);
  }

  updatePuntoMuestreo(id: number, puntoMuestreoData: Partial<CreatePuntoMuestreoRequest>): Observable<PuntoMuestreoResponse> {
    return this.http.put<PuntoMuestreoResponse>(`${this.apiConfig.puntosMuestreoEndpoint()}${id}/`, puntoMuestreoData);
  }

  deletePuntoMuestreo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.puntosMuestreoEndpoint()}${id}/`);
  }

  /** Guarda el límite del parámetro en el punto y, si se indica, un horario de medición. */
  asignarParametro(idPunto: number, request: AsignarParametroRequest): Observable<void> {
    return this.http.post<void>(`${this.apiConfig.puntosMuestreoEndpoint()}${idPunto}/asignar-parametro/`, request);
  }

  /** Quita el parámetro del punto (límite y horarios). Falla si ya tiene mediciones. */
  quitarParametro(idPunto: number, idParametro: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.puntosMuestreoEndpoint()}${idPunto}/parametros/${idParametro}/`);
  }

  /** Quita un solo horario de medición de un parámetro en un punto. */
  quitarHorario(idParametroPuntoMuestreo: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.parametrosPuntoMuestreoEndpoint()}${idParametroPuntoMuestreo}/`);
  }
}
