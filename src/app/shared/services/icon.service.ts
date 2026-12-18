import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })

export class IconService {
  // Signal con el registro de iconos disponibles
  private readonly iconsRegistry = signal<Record<string, string>>({
    error: 'error',
    check: 'check',
    delete: 'delete',
    edit: 'edit',
    plus: 'plus',
    save: 'save',
    'save-check': 'save-check',
    user: 'user'
  });

  // Signal para obtener la ruta base de los iconos
  private readonly basePath = 'assets/icons';

  // Signal computada para obtener la ruta completa de un icono
  getIconPath = (iconName: string) => {
    return computed(() => {
      const iconFileName = this.iconsRegistry()[iconName];
      if (!iconFileName) {
        console.warn(`Icono "${iconName}" no encontrado en el registro`);
        return '';
      }
      return `${this.basePath}/${iconFileName}.svg`;
    });
  };
}
