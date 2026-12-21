import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { primerNombre, rolActual } from '../../../shared/utils/usuario';

@Component({
  selector: 'app-welcome-component',
  templateUrl: './welcome-component.html',
  styleUrl: './welcome-component.scss',
})

export class WelcomeComponent {
  private readonly authService = inject(AuthService);

  /** Solo el primer nombre: el nombre completo ya está en la barra superior. */
  readonly saludo = signal<string>('');
  /** "Supervisora · lunes 21 de diciembre" */
  readonly detalle = signal<string>('');

  constructor() {
    this.actualizar();
    // Al cambiar de rol desde el menú se vuelve aquí: el rol mostrado debe seguirlo
    this.authService.selectedRole$.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(() => this.actualizar());
  }

  private actualizar(): void {
    const datos = this.authService.getUserData();
    const nombre = primerNombre(datos?.nombre) || datos?.nombre_usuario || '';
    const bienvenida = { M: 'Bienvenido', F: 'Bienvenida' }[datos?.genero ?? ''];
    // Sin género registrado, una forma neutra en vez de "Bienvenid@"
    this.saludo.set(bienvenida ? `${bienvenida}, ${nombre}` : `Te damos la bienvenida, ${nombre}`);

    const hoy = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const rol = rolActual(datos, this.authService.getSelectedRole());
    this.detalle.set([rol, hoy].filter(Boolean).join(' · '));
  }
}
