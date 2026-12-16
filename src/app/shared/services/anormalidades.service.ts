import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { AnormalidadesListResponse, AnormalidadResponse, GetAnormalidadesParams, RegistrarAccionRequest, ResumenAnormalidades } from '../interfaces/anormalidades-interface';

@Injectable({
  providedIn: 'root',
})

export class AnormalidadesService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getAnormalidades(filtros: GetAnormalidadesParams = {}): Observable<AnormalidadesListResponse> {
    return this.http.get<AnormalidadesListResponse>(this.apiConfig.anormalidadesEndpoint(), { params: this.toParams(filtros) });
  }

  /** Cantidad por estado con los mismos filtros de la lista. */
  getResumen(filtros: GetAnormalidadesParams = {}): Observable<ResumenAnormalidades> {
    return this.http.get<ResumenAnormalidades>(`${this.apiConfig.anormalidadesEndpoint()}resumen/`, { params: this.toParams(filtros) });
  }

  getAnormalidad(id: number): Observable<AnormalidadResponse> {
    return this.http.get<AnormalidadResponse>(`${this.apiConfig.anormalidadesEndpoint()}${id}/`);
  }

  registrarAccion(id: number, data: RegistrarAccionRequest): Observable<AnormalidadResponse> {
    return this.http.post<AnormalidadResponse>(`${this.apiConfig.anormalidadesEndpoint()}${id}/acciones/`, data);
  }

  reabrir(id: number, motivo: string): Observable<AnormalidadResponse> {
    return this.http.post<AnormalidadResponse>(`${this.apiConfig.anormalidadesEndpoint()}${id}/reabrir/`, { motivo });
  }

  private toParams(filtros: GetAnormalidadesParams): HttpParams {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') {
        params = params.set(clave, String(valor));
      }
    }
    return params;
  }
}
