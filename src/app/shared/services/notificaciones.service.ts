import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiConfigService } from '../../core/services/api-config.service';
import { Notificacion, NotificacionesResponse } from '../interfaces/anormalidades-interface';

const MAXIMO_EN_CAMPANA = 10;

/** Avisos de anormalidades del usuario. La campana y el detalle comparten este estado. */
@Injectable({
  providedIn: 'root',
})

export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  readonly notificaciones = signal<Notificacion[]>([]);
  readonly noLeidas = signal<number>(0);

  cargar(): Observable<NotificacionesResponse> {
    const params = new HttpParams().set('page_size', MAXIMO_EN_CAMPANA);
    return this.http.get<NotificacionesResponse>(this.apiConfig.notificacionesEndpoint(), { params }).pipe(
      tap(({ results, no_leidas }) => {
        this.notificaciones.set(results);
        this.noLeidas.set(no_leidas);
      })
    );
  }

  /** Marca como leído el aviso de una anormalidad o, sin id, todos. */
  leer(idAnormalidad?: number): void {
    const data = idAnormalidad === undefined ? {} : { id_anormalidad: idAnormalidad };
    this.http.post<void>(`${this.apiConfig.notificacionesEndpoint()}leer/`, data).subscribe({
      next: () => this.refrescar(),
      // No es crítico: seguirá como no leído y se puede volver a marcar
      error: () => undefined,
    });
  }

  refrescar(): void {
    this.cargar().subscribe({ error: () => undefined });
  }

  limpiar(): void {
    this.notificaciones.set([]);
    this.noLeidas.set(0);
  }
}
