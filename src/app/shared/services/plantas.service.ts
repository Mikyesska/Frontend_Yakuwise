import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreatePlantaRequest, GetPlantasParams, PlantaResponse, PlantasListResponse } from '../interfaces/plantas-interface';
import { FlujoPlanta } from '../interfaces/flujo-planta-interface';

@Injectable({
  providedIn: 'root',
})

export class PlantasService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getPlantas(params: GetPlantasParams = {}): Observable<PlantasListResponse> {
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

    if (params.tipo_planta !== undefined) {
      httpParams = httpParams.set('tipo_planta', params.tipo_planta.toString());
    }

    if (params.proyecto !== undefined) {
      httpParams = httpParams.set('proyecto', params.proyecto.toString());
    }

    return this.http.get<PlantasListResponse>(
      this.apiConfig.plantasEndpoint(),
      { params: httpParams }
    );
  }

  getPlantaById(id: number): Observable<PlantaResponse> {
    return this.http.get<PlantaResponse>(`${this.apiConfig.plantasEndpoint()}${id}/`);
  }

  createPlanta(plantaData: CreatePlantaRequest): Observable<PlantaResponse> {
    return this.http.post<PlantaResponse>(this.apiConfig.plantasEndpoint(), plantaData);
  }

  updatePlanta(id: number, plantaData: Partial<CreatePlantaRequest>): Observable<PlantaResponse> {
    return this.http.put<PlantaResponse>(`${this.apiConfig.plantasEndpoint()}${id}/`, plantaData);
  }

  deletePlanta(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.plantasEndpoint()}${id}/`);
  }

  /** Planta con sus etapas → puntos de muestreo → parámetros (límites y horarios). */
  getFlujo(id: number): Observable<FlujoPlanta> {
    return this.http.get<FlujoPlanta>(`${this.apiConfig.plantasEndpoint()}${id}/flujo/`);
  }
}
