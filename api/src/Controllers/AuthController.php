<?php
/**
 * Login (POST /auth/login) y usuario actual (GET /auth/me).
 */

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Password;
use App\Core\Response;
use App\Db\Database;

class AuthController
{
    /**
     * Recibe email y contraseña, busca en users y verifica el hash bcrypt.
     * Devuelve el usuario sin password_hash.
     */
    public function login(array $request): void
    {
        $body = $request['body'];
        $email = isset($body['email']) ? trim((string) $body['email']) : '';
        $password = $body['password'] ?? '';

        if ( $email === '' || $password === '' ) {
            Response::error('Email y contraseña requeridos', 400);
            return;
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, email, password_hash, role FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $row = $stmt->fetch();

        if ( ! $row || ! Password::verify($password, $row['password_hash']) ) {
            Response::error('Credenciales incorrectas', 401);
            return;
        }

        $user = [
            'id'    => (int) $row['id'],
            'email' => $row['email'],
            'role'  => $row['role'],
        ];
        Auth::setUser($user);

        Response::success([
            'user'    => $user,
            'message' => 'Login correcto',
        ]);
    }

    /** Devuelve el usuario restaurado desde X-Auth-User o desde login. */
    public function me(array $request): void
    {
        $user = Auth::user();
        Response::success(['user' => $user]);
    }
}
