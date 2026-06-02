<?php
/**
 * Comprueba sesión y, si la ruta lo pide, que el rol esté permitido.
 * roles vacío = solo exige estar logueado.
 */

namespace App\Middleware;

use App\Core\Auth;
use App\Core\Response;

class RequireAccess
{
    /**
     * Devuelve true si puede acceder; si no, responde 401/403 y devuelve false.
     */
    public static function check(array $request, array $roles = []): bool
    {
        if ( ! Auth::check() ) {
            Response::error('No autenticado', 401);
            return false;
        }

        if ( count($roles) > 0 && ! Auth::hasRole($roles) ) {
            Response::error('Acceso denegado', 403);
            return false;
        }

        return true;
    }
}
