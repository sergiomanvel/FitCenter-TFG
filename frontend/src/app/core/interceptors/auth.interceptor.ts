// Interceptor HTTP: adjunta el usuario en base64 como cabecera X-Auth-User
// en cada petición para que la API lo identifique sin necesidad de sesión de servidor.
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // inject() funciona aquí porque el interceptor es una función, no una clase.
  const auth = inject(AuthService);
  const user = auth.getCurrentUser();

  if (user) {
    // Serializo el usuario en base64 y lo adjunto como cabecera X-Auth-User.
    const encoded = btoa(JSON.stringify(user));
    // Las peticiones HTTP son inmutables; clone() devuelve una copia con la cabecera añadida.
    req = req.clone({ setHeaders: { 'X-Auth-User': encoded } });
  }

  return next(req);
};
