<?php
/**
 * Configuración mínima de la API.
 *
 * En local (XAMPP) valen los valores por defecto.
 * En Railway se leen DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS,
 * API_BASE_PATH y CORS_ORIGIN con getenv().
 */

/**
 * Lee una variable de entorno; si no existe o está vacía, usa el valor por defecto.
 */
function fitcenter_env( string $name, string $default ): string {
	$value = getenv( $name );
	return ( false !== $value && '' !== $value ) ? $value : $default;
}

// Path base de la API (RewriteBase en local, /api en Railway).
define( 'API_BASE_PATH', fitcenter_env( 'API_BASE_PATH', '/ProyectoTFG/api/public' ) );

// Base de datos.
define( 'DB_HOST',    fitcenter_env( 'DB_HOST', 'localhost' ) );
define( 'DB_PORT',    (int) fitcenter_env( 'DB_PORT', '3306' ) );
define( 'DB_NAME',    fitcenter_env( 'DB_NAME', 'proyecto_tfg' ) );
define( 'DB_USER',    fitcenter_env( 'DB_USER', 'root' ) );
define( 'DB_PASS',    fitcenter_env( 'DB_PASS', '' ) );
define( 'DB_CHARSET', 'utf8mb4' );

// CORS: '*' en local; en Railway frontend y API comparten dominio.
define( 'CORS_ORIGIN', fitcenter_env( 'CORS_ORIGIN', '*' ) );
