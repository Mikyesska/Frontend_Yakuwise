import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { CreateNormaRequest, GetNormasParams, NormaResponse, NormasListResponse } from '../interfaces/normas-interface';

@Injectable({
  providedIn: 'root',
})

export class NormasService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getNormas(params: GetNormasParams = {}): Observable<NormasListResponse> {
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

    return this.http.get<NormasListResponse>(
      this.apiConfig.normasEndpoint(),
      { params: httpParams }
    );
  }

  getNormaById(id: number): Observable<NormaResponse> {
    return this.http.get<NormaResponse>(`${this.apiConfig.normasEndpoint()}${id}/`);
  }

  createNorma(normaData: CreateNormaRequest): Observable<NormaResponse> {
    return this.http.post<NormaResponse>(this.apiConfig.normasEndpoint(), normaData);
  }

  updateNorma(id: number, normaData: Partial<CreateNormaRequest>): Observable<NormaResponse> {
    return this.http.put<NormaResponse>(`${this.apiConfig.normasEndpoint()}${id}/`, normaData);
  }

  deleteNorma(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiConfig.normasEndpoint()}${id}/`);
  }
}
