import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateProyectoRequest, GetProyectosParams, ProyectoResponse, ProyectosListResponse } from '../interfaces/proyectos-interface';

@Injectable({
  providedIn: 'root',
})

export class ProyectosService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getProyectos(params: GetProyectosParams = {}): Observable<ProyectosListResponse> {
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

    if (params.id_cliente !== undefined) {
      httpParams = httpParams.set('id_cliente', params.id_cliente.toString());
    }

    return this.http.get<ProyectosListResponse>(
      this.apiConfig.proyectosEndpoint(),
      { params: httpParams }
    );
  }

  getProyectoById(id: number): Observable<ProyectoResponse> {
    return this.http.get<ProyectoResponse>(`${this.apiConfig.proyectosEndpoint()}${id}/`);
  }

  createProyecto(proyectoData: CreateProyectoRequest): Observable<ProyectoResponse> {
    return this.http.post<ProyectoResponse>(this.apiConfig.proyectosEndpoint(), proyectoData);
  }

  updateProyecto(id: number, proyectoData: Partial<CreateProyectoRequest>): Observable<ProyectoResponse> {
    return this.http.put<ProyectoResponse>(`${this.apiConfig.proyectosEndpoint()}${id}/`, proyectoData);
  }

  deleteProyecto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.proyectosEndpoint()}${id}/`);
  }
}
