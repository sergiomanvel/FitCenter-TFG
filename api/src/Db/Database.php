<?php
/**
 * Conexión PDO a MySQL. Una sola instancia reutilizada en toda la petición.
 */

namespace App\Db;

use PDO;
use PDOException;

class Database
{
    private static $instance = null;

    /** Devuelve la conexión PDO (la crea la primera vez). */
    public static function getConnection(): PDO
    {
        if (self::$instance === null) {
            // port= hace falta en Railway; en XAMPP suele ser 3306.
            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=%s',
                DB_HOST,
                DB_PORT,
                DB_NAME,
                DB_CHARSET
            );
            self::$instance = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                // utf8mb4 para tildes y emojis al leer/escribir.
                PDO::MYSQL_ATTR_INIT_COMMAND => 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci',
            ]);
        }
        return self::$instance;
    }

    /** Cierra la conexión (útil en tests). */
    public static function close(): void
    {
        self::$instance = null;
    }
}
