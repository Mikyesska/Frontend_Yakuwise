import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { Actividad, ActividadesListResponse, ActividadRequest, GetActividadesParams } from '../interfaces/actividades-interface';
import { aParametros } from './parametros-http';

@Injectable({
  providedIn: 'root',
})

export class ActividadesService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getActividades(filtros: GetActividadesParams = {}): Observable<ActividadesListResponse> {
    return this.http.get<ActividadesListResponse>(this.apiConfig.actividadesEndpoint(), { params: aParametros(filtros) });
  }

  /** Se envía como formulario: los datos y las fotos en un solo paso. */
  crear(datos: ActividadRequest, fotos: File[]): Observable<Actividad> {
    const formulario = new FormData();
    for (const [clave, valor] of Object.entries(datos)) {
      formulario.append(clave, String(valor));
    }
    fotos.forEach(foto => formulario.append('fotos', foto, foto.name));
    return this.http.post<Actividad>(this.apiConfig.actividadesEndpoint(), formulario);
  }

  actualizar(id: number, datos: Partial<ActividadRequest>): Observable<Actividad> {
    return this.http.patch<Actividad>(`${this.apiConfig.actividadesEndpoint()}${id}/`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.actividadesEndpoint()}${id}/`);
  }

  agregarFotos(id: number, fotos: File[]): Observable<Actividad> {
    const formulario = new FormData();
    fotos.forEach(foto => formulario.append('fotos', foto, foto.name));
    return this.http.post<Actividad>(`${this.apiConfig.actividadesEndpoint()}${id}/fotos/`, formulario);
  }

  quitarFoto(id: number, idFoto: number): Observable<Actividad> {
    return this.http.delete<Actividad>(`${this.apiConfig.actividadesEndpoint()}${id}/fotos/${idFoto}/`);
  }
}
