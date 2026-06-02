// Guard de acceso: verifica que hay sesión activa y que el rol está permitido.
// Si no pasa la comprobación, redirige a /login.
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const accessGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Sin sesión, redirige a login.
  if (!auth.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }

  // Roles permitidos definidos en app.routes.ts (data.roles).
  const allowedRoles = route.data['roles'] as string[] | undefined;
  // Si el rol del usuario no está en la lista, redirige a login.
  if (allowedRoles?.length && !allowedRoles.includes(auth.getRole() ?? '')) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};
