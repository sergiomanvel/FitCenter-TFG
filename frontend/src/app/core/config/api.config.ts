// URL base de la API. El valor viene de environment.ts (dev) o environment.prod.ts (prod).
// Centralizo aquí para no repetirlo en cada servicio.
import { environment } from '../../../environments/environment';

export const API_URL = environment.API_URL;
