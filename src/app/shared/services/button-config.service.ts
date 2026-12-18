import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root'})

export class ButtonConfigService {
  // Signal reactiva para el color por defecto de la aplicación
  defaultColor = signal<'primary' | 'secondary' | 'accent'>('primary');
}
