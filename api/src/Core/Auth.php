<?php
/**
 * Usuario actual de la petición.
 * Se rellena en login o al decodificar X-Auth-User en index.php.
 */

namespace App\Core;

class Auth
{
    /** Usuario logueado (id, email, role) o null. */
    private static $current_user = null;

    /** Guarda el usuario actual. */
    public static function setUser(array $user): void
    {
        self::$current_user = $user;
    }

    /** Devuelve el usuario actual o null. */
    public static function user(): ?array
    {
        return self::$current_user;
    }

    /** true si hay sesión activa (RequireAccess lo usa para 401). */
    public static function check(): bool
    {
        return self::$current_user !== null;
    }

    /** Rol del usuario (admin, trainer, client) o null. */
    public static function role(): ?string
    {
        return self::$current_user['role'] ?? null;
    }

    /** true si el usuario tiene uno de los roles indicados. */
    public static function hasRole(array $roles): bool
    {
        $role = self::role();
        return $role !== null && in_array($role, $roles, true);
    }
}
