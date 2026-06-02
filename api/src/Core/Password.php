<?php
/**
 * Contraseñas con bcrypt (password_hash / password_verify de PHP).
 */

namespace App\Core;

class Password
{
    /** Genera un hash bcrypt para guardar en la BD. */
    public static function hash(string $plain): string
    {
        return password_hash($plain, PASSWORD_BCRYPT);
    }

    /** Comprueba si la contraseña en texto coincide con el hash. */
    public static function verify(string $plain, string $hash): bool
    {
        return password_verify($plain, $hash);
    }
}
