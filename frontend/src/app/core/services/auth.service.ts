// Servicio de autenticación: login, logout y persistencia de sesión en localStorage.
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, catchError } from 'rxjs';
import { API_URL } from '../config/api.config';
import { ApiResponse } from '../models/dashboard.models';

export interface User {
  id: number;
  email: string;
  role: 'admin' | 'trainer' | 'client';
}

/** Forma de la respuesta de /auth/login: envuelve el usuario en data. */
export type AuthResponse = ApiResponse<{ user: User; message?: string }>;

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser: User | null = null;

  constructor(private http: HttpClient) {
    // Recupero la sesión guardada en localStorage al arrancar la app.
    const stored = localStorage.getItem('auth_user');
    if (stored) {
      try {
        // JSON.parse convierte el texto guardado en un objeto User.
        this.currentUser = JSON.parse(stored) as User;
      } catch {
        // Si el JSON está corrupto, lo elimino para evitar errores.
        localStorage.removeItem('auth_user');
      }
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_URL}/auth/login`, { email, password })
      .pipe(
        // tap() se ejecuta cuando la petición va bien, sin cambiar el valor devuelto.
        tap((response) => {
          // Si el login es correcto, guardo el usuario en memoria y localStorage.
          if (response.ok && response.data?.user) {
            this.setUser(response.data.user);
          }
        }),
        // Si la petición falla (red, credenciales...), devuelvo un error controlado.
        catchError(() => of({ ok: false, error: 'Credenciales incorrectas' }))
      );
  }

  logout(): void {
    this.currentUser = null;
    localStorage.removeItem('auth_user');
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  getRole(): User['role'] | null {
    return this.currentUser ? this.currentUser.role : null;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  private setUser(user: User): void {
    // En memoria para uso inmediato en guards y componentes.
    this.currentUser = user;
    // En localStorage para que la sesión sobreviva a una recarga del navegador.
    localStorage.setItem('auth_user', JSON.stringify(user));
  }
}
