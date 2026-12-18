import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { Foto } from '../interfaces/fotos-interface';
import { CorregirMonitoreoRequest, GetMonitoreosParams, Jornada, MonitoreoResponse, MonitoreosListResponse, RegistrarMonitoreoRequest, RegistrarMonitoreoResponse } from '../interfaces/monitoreos-interface';

@Injectable({
  providedIn: 'root',
})

export class MonitoreosService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  /** Hoja de registro de la planta. Sin fecha, el servidor usa la de hoy. */
  getJornada(idPlanta: number, fecha?: string | null): Observable<Jornada> {
    let params = new HttpParams().set('planta', idPlanta);
    if (fecha) {
      params = params.set('fecha', fecha);
    }
    return this.http.get<Jornada>(`${this.apiConfig.monitoreosEndpoint()}jornada/`, { params });
  }

  registrar(data: RegistrarMonitoreoRequest): Observable<RegistrarMonitoreoResponse> {
    return this.http.post<RegistrarMonitoreoResponse>(`${this.apiConfig.monitoreosEndpoint()}registrar/`, data);
  }

  corregir(id: number, data: CorregirMonitoreoRequest): Observable<MonitoreoResponse> {
    return this.http.post<MonitoreoResponse>(`${this.apiConfig.monitoreosEndpoint()}${id}/corregir/`, data);
  }

  subirFoto(id: number, foto: File): Observable<{ foto: Foto | null }> {
    const formulario = new FormData();
    formulario.append('foto', foto, foto.name);
    return this.http.post<{ foto: Foto | null }>(`${this.apiConfig.monitoreosEndpoint()}${id}/foto/`, formulario);
  }

  quitarFoto(id: number): Observable<{ foto: Foto | null }> {
    return this.http.delete<{ foto: Foto | null }>(`${this.apiConfig.monitoreosEndpoint()}${id}/foto/`);
  }

  getMonitoreos(filtros: GetMonitoreosParams = {}): Observable<MonitoreosListResponse> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') {
        params = params.set(clave, String(valor));
      }
    }
    return this.http.get<MonitoreosListResponse>(this.apiConfig.monitoreosEndpoint(), { params });
  }
}
