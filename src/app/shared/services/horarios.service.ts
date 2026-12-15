import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateHorarioRequest, GetHorariosParams, HorarioResponse, HorariosListResponse } from '../interfaces/horarios-interface';

@Injectable({
  providedIn: 'root',
})

export class HorariosService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getHorarios(params: GetHorariosParams = {}): Observable<HorariosListResponse> {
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

    return this.http.get<HorariosListResponse>(
      this.apiConfig.horariosEndpoint(),
      { params: httpParams }
    );
  }

  getHorarioById(id: number): Observable<HorarioResponse> {
    return this.http.get<HorarioResponse>(`${this.apiConfig.horariosEndpoint()}${id}/`);
  }

  createHorario(horarioData: CreateHorarioRequest): Observable<HorarioResponse> {
    return this.http.post<HorarioResponse>(this.apiConfig.horariosEndpoint(), horarioData);
  }

  updateHorario(id: number, horarioData: Partial<CreateHorarioRequest>): Observable<HorarioResponse> {
    return this.http.put<HorarioResponse>(`${this.apiConfig.horariosEndpoint()}${id}/`, horarioData);
  }

  deleteHorario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.horariosEndpoint()}${id}/`);
  }
}
