import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { PerfilContacto, PerfilResponse } from '../interfaces/perfil-interface';

@Injectable({
  providedIn: 'root',
})

export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getPerfil(): Observable<PerfilResponse> {
    return this.http.get<PerfilResponse>(this.apiConfig.perfilEndpoint());
  }

  subirFoto(foto: File): Observable<PerfilResponse> {
    const formulario = new FormData();
    formulario.append('foto', foto, foto.name);
    return this.http.post<PerfilResponse>(`${this.apiConfig.perfilEndpoint()}foto/`, formulario);
  }

  quitarFoto(): Observable<PerfilResponse> {
    return this.http.delete<PerfilResponse>(`${this.apiConfig.perfilEndpoint()}foto/`);
  }

  updateContacto(contacto: PerfilContacto): Observable<PerfilResponse> {
    return this.http.patch<PerfilResponse>(this.apiConfig.perfilEndpoint(), contacto);
  }
}
