import { Injectable } from '@angular/core'; // permite inyectarlo en componentes
import { HttpClient } from '@angular/common/http'; // realiza las peticiones HTTP
import { Observable } from 'rxjs'; // tipo de flujo asíncrono
import { API_URL } from '../config/api.config'; // URL base de la API
import { ProgressEntry, ApiResponse } from '../models/dashboard.models'; // tipos de datos de la API

/** Peticiones HTTP de progreso para el rol client. */
@Injectable({ providedIn: 'root' })
export class ClientProgressService {
  constructor(private http: HttpClient) {}

  /** Obtiene todas las mediciones del cliente autenticado. */
  list(): Observable<ApiResponse<{ entries: ProgressEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: ProgressEntry[] }>>(`${API_URL}/client/progress`);
  }

  /** Envía una nueva medición de peso y medidas corporales opcionales. */
  add(body: Record<string, unknown>): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${API_URL}/client/progress`, body);
  }
}
