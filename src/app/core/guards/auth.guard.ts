import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  // Tras iniciar sesión se vuelve a lo que se quería abrir (p. ej. el enlace de un correo)
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
