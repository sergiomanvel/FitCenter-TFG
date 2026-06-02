import { Injectable } from '@angular/core'; // permite inyectarlo en componentes
import { HttpClient } from '@angular/common/http'; // realiza las peticiones HTTP
import { Observable } from 'rxjs'; // tipo de flujo asíncrono
import { API_URL } from '../config/api.config'; // URL base de la API
import { TrainerItem, ClientItem, AdminClientItem, ClientDashboardData, ProgressEntry, ApiResponse } from '../models/dashboard.models'; // tipos de datos de la API

/** Peticiones HTTP del panel según el rol: admin, trainer o cliente. */
@Injectable({ providedIn: 'root' }) // singleton: una instancia compartida en toda la app
export class DashboardApiService {
  constructor(private http: HttpClient) {}

  /** Lista todos los entrenadores (admin). */
  getTrainers(): Observable<ApiResponse<{ trainers: TrainerItem[] }>> {
    return this.http.get<ApiResponse<{ trainers: TrainerItem[] }>>(`${API_URL}/admin/trainers`);
  }

  /** Crea un entrenador nuevo. */
  createTrainer(body: { name: string; email: string; phone: string; password: string }): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/trainers`, body);
  }

  /** Actualiza nombre y teléfono de un entrenador. */
  updateTrainer(body: { trainer_id: number; name: string; phone: string }): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/trainers/update`, body);
  }

  /** Lista todos los clientes con su entrenador (admin). */
  getAdminClients(): Observable<ApiResponse<{ clients: AdminClientItem[] }>> {
    return this.http.get<ApiResponse<{ clients: AdminClientItem[] }>>(`${API_URL}/admin/clients`);
  }

  /** Actualiza nombre, teléfono y entrenador de un cliente. */
  updateClient(body: { client_id: number; name: string; phone: string; trainer_id: number }): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/clients/update`, body);
  }

  /** Crea un cliente nuevo. */
  createClient(body: { name: string; email: string; phone: string; password: string; trainer_id: number }): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/clients`, body);
  }

  /** Elimina un cliente y su usuario asociado. */
  deleteClient(client_id: number): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/clients/delete`, { client_id });
  }

  /** Elimina un entrenador y su usuario. El backend bloquea si tiene clientes asignados. */
  deleteTrainer(trainer_id: number): Observable<ApiResponse<{ message: string }>> {
    return this.http.post<ApiResponse<{ message: string }>>(`${API_URL}/admin/trainers/delete`, { trainer_id });
  }

  /** Registra una medición de progreso para un cliente del trainer. */
  createTrainerClientProgress(body: Record<string, unknown>): Observable<ApiResponse<{ entry: ProgressEntry }>> {
    return this.http.post<ApiResponse<{ entry: ProgressEntry }>>(`${API_URL}/trainer/client-progress`, body);
  }

  /** Obtiene el historial de progreso de un cliente del trainer. */
  getTrainerClientProgress(clientId: number): Observable<ApiResponse<{ entries: ProgressEntry[] }>> {
    return this.http.get<ApiResponse<{ entries: ProgressEntry[] }>>(`${API_URL}/trainer/client-progress?client_id=${clientId}`);
  }

  /** Obtiene los clientes asignados al entrenador autenticado. */
  getTrainerClients(): Observable<ApiResponse<{ clients: ClientItem[] }>> {
    return this.http.get<ApiResponse<{ clients: ClientItem[] }>>(`${API_URL}/trainer/clients`);
  }

  /** Obtiene la ficha del cliente logueado con los datos de su entrenador. */
  getClientDashboard(): Observable<ApiResponse<{ client?: ClientDashboardData }>> {
    return this.http.get<ApiResponse<{ client?: ClientDashboardData }>>(`${API_URL}/client/dashboard`);
  }
}
