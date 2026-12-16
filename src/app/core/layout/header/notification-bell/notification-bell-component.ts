import { Component, computed, DestroyRef, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, EMPTY, exhaustMap, filter, fromEvent, merge, timer } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../../services/auth.service';
import { Notificacion } from '../../../../shared/interfaces/anormalidades-interface';
import { AlertService } from '../../../../shared/services/alert.service';
import { NotificacionesService } from '../../../../shared/services/notificaciones.service';

const RUTA_ANORMALIDADES = '/api/monitoreo/anormalidades';
const INTERVALO_MS = 60_000;

/** Campana de avisos: solo aparece a quien atiende anormalidades. */
@Component({
  selector: 'app-notification-bell-component',
  imports: [DatePipe, MatIconModule, MatMenuModule],
  templateUrl: './notification-bell-component.html',
  styleUrl: './notification-bell-component.scss',
})

export class NotificationBellComponent {
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);
  private readonly service = inject(NotificacionesService);
  private readonly userData = toSignal(this.authService.userData$, { initialValue: this.authService.getUserData() });
  /** Último aviso conocido. null = primera carga: lo que ya estaba no se anuncia. */
  private ultimoId: number | null = null;

  readonly notificaciones = this.service.notificaciones;
  readonly noLeidas = this.service.noLeidas;
  readonly visible = computed(() => !!this.userData()?.modulos?.some(
    modulo => modulo.menus.some(menu => menu.estado && menu.ruta === RUTA_ANORMALIDADES)));
  readonly etiqueta = computed(() => {
    const total = this.noLeidas();
    return total ? `Avisos: ${total} sin leer` : 'Avisos';
  });

  constructor() {
    // Cada minuto y al volver a la pestaña; con la pestaña oculta no se consulta
    merge(timer(0, INTERVALO_MS), fromEvent(document, 'visibilitychange')).pipe(
      filter(() => this.visible() && !document.hidden),
      exhaustMap(() => this.service.cargar().pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe(({ results }) => this.anunciarNuevos(results));
    inject(DestroyRef).onDestroy(() => this.service.limpiar());
  }

  abrir(aviso: Notificacion): void {
    this.router.navigate([RUTA_ANORMALIDADES], { queryParams: { id: aviso.id_anormalidad } });
  }

  verTodas(): void {
    this.router.navigate([RUTA_ANORMALIDADES]);
  }

  leerTodas(event: Event): void {
    // El menú queda abierto para ver el resultado
    event.stopPropagation();
    this.service.leer();
  }

  private anunciarNuevos(avisos: Notificacion[]): void {
    const anterior = this.ultimoId;
    this.ultimoId = Math.max(anterior ?? 0, ...avisos.map(a => a.id_notificacion));
    if (anterior === null) return;
    const nuevos = avisos.filter(a => a.id_notificacion > anterior && !a.leida);
    if (nuevos.length === 1) {
      this.alertService.warning(`${nuevos[0].titulo}: ${nuevos[0].detalle}`, 5000);
    } else if (nuevos.length > 1) {
      this.alertService.warning(`${nuevos.length} mediciones nuevas fuera del límite.`, 5000);
    }
  }
}
