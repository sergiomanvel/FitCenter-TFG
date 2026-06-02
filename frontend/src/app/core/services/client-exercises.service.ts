import { Injectable } from '@angular/core'; // permite inyectarlo en componentes
import { HttpClient } from '@angular/common/http'; // realiza las peticiones HTTP
import { Observable } from 'rxjs'; // tipo de flujo asíncrono
import { API_URL } from '../config/api.config'; // URL base de la API
import { ExerciseEntry, ApiResponse } from '../models/dashboard.models'; // tipos de datos de la API

/** Peticiones HTTP de ejercicios para los roles trainer y client. */
@Injectable({ providedIn: 'root' })
export class ClientExercisesService {
  constructor(private http: HttpClient) {}

  /** Trainer: lista los ejercicios de un cliente. */
  getForTrainer(clientId: number): Observable<ApiResponse<{ entries: ExerciseEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: ExerciseEntry[] }>>(
      `${API_URL}/trainer/client-exercises?client_id=${clientId}`,
    );
  }

  /** Trainer: crea un ejercicio para un cliente. */
  createForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ entry: ExerciseEntry }>> {
    return this.http.post<ApiResponse<{ entry: ExerciseEntry }>>(
      `${API_URL}/trainer/client-exercises`,
      body,
    );
  }

  /** Trainer: actualiza un ejercicio existente. */
  updateForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ entry: ExerciseEntry }>> {
    return this.http.post<ApiResponse<{ entry: ExerciseEntry }>>(
      `${API_URL}/trainer/client-exercises/update`,
      body,
    );
  }

  /** Trainer: elimina un ejercicio. */
  deleteForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(
      `${API_URL}/trainer/client-exercises/delete`,
      body,
    );
  }

  /** Client: lista los ejercicios asignados al cliente autenticado (solo lectura). */
  listForClient(): Observable<ApiResponse<{ entries: ExerciseEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: ExerciseEntry[] }>>(
      `${API_URL}/client/exercises`,
    );
  }
}
