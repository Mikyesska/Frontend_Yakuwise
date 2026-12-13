import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiConfigService } from "../../core/services/api-config.service";
import { Observable } from 'rxjs';
import { CreateProyectoRequest, GetProyectosParams, ProyectoResponse, ProyectosListResponse } from '../interfaces/proyectos-interface';

@Injectable({
  providedIn: 'root',
})


export class ProyectosService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);
  
  createProyecto(proyectoData: CreateProyectoRequest): Observable<ProyectoResponse> {
    return this.http.post<any>(
      this.apiConfig.proyectosEndpoint(),
      proyectoData
    );
  }

  getProyectos(params: GetProyectosParams = {}): Observable<ProyectosListResponse> {  
    let httpParams = new HttpParams();

    if (params.search !== undefined && params.search !== null) {
      httpParams = httpParams.set('search', params.search);
    }

    if (params.ordering !== undefined && params.ordering !== null) {
      httpParams = httpParams.set('ordering', params.ordering);
    }

    if (params.page !== undefined && params.page !== null) {
      httpParams = httpParams.set('page', params.page.toString());
    }

    if (params.page_size !== undefined && params.page_size !== null) {
      httpParams = httpParams.set('page_size', params.page_size.toString());
    }
    
    if (params.id_cliente !== undefined && params.id_cliente !== null) {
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
  
  updateProyecto(id: number, proyectoData: Partial<CreateProyectoRequest>): Observable<ProyectoResponse> {
    return this.http.put<ProyectoResponse>(`${this.apiConfig.proyectosEndpoint()}${id}/`, proyectoData);
  }
  
  patchProyectoOrder(id: number, orden: number): Observable<ProyectoResponse> {
    return this.http.patch<ProyectoResponse>(`${this.apiConfig.proyectosEndpoint()}${id}/`, { orden });
  }
  
  deleteProyecto(id: number): Observable<any> {
    return this.http.delete(`${this.apiConfig.proyectosEndpoint()}${id}/`);
  }
  
}
