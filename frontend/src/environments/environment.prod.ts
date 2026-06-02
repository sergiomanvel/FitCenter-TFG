// Configuración de entorno para producción (Railway).
// La URL es relativa porque el frontend y la API se sirven desde el mismo dominio.
// Así no hay problemas de CORS y la URL funciona en cualquier dominio de Railway.
export const environment = {
	production: true,
	API_URL: '/api',
};
