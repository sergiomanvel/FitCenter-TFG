import { Injectable } from '@angular/core'; // permite inyectarlo en componentes
import { HttpClient } from '@angular/common/http'; // realiza las peticiones HTTP
import { Observable } from 'rxjs'; // tipo de flujo asíncrono
import { API_URL } from '../config/api.config'; // URL base de la API
import { RecipeEntry, ApiResponse } from '../models/dashboard.models'; // tipos de datos de la API

/** Peticiones HTTP de recetas para los roles trainer y client. */
@Injectable({ providedIn: 'root' })
export class ClientRecipesService {
  constructor(private http: HttpClient) {}

  /** Trainer: lista las recetas de un cliente. */
  getForTrainer(clientId: number): Observable<ApiResponse<{ entries: RecipeEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: RecipeEntry[] }>>(
      `${API_URL}/trainer/client-recipes?client_id=${clientId}`,
    );
  }

  /** Trainer: crea una receta para un cliente. */
  createForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ entry: RecipeEntry }>> {
    return this.http.post<ApiResponse<{ entry: RecipeEntry }>>(
      `${API_URL}/trainer/client-recipes`,
      body,
    );
  }

  /** Trainer: actualiza una receta existente. */
  updateForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ entry: RecipeEntry }>> {
    return this.http.post<ApiResponse<{ entry: RecipeEntry }>>(
      `${API_URL}/trainer/client-recipes/update`,
      body,
    );
  }

  /** Trainer: elimina una receta. */
  deleteForTrainer(body: Record<string, unknown>): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(
      `${API_URL}/trainer/client-recipes/delete`,
      body,
    );
  }

  /** Client: lista las recetas asignadas al cliente autenticado (solo lectura). */
  listForClient(): Observable<ApiResponse<{ entries: RecipeEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: RecipeEntry[] }>>(
      `${API_URL}/client/recipes`,
    );
  }
}
