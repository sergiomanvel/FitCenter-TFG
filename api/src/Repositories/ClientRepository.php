<?php
/**
 * Acceso a la tabla clients: obtiene el id interno a partir del user_id.
 */

namespace App\Repositories;

use App\Db\Database;
use PDO;

class ClientRepository
{
    /** Devuelve clients.id para un users.id, o null si no hay fila. */
    public function findIdByUserId(int $userId): ?int
    {
        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM clients WHERE user_id = ? LIMIT 1');
        $stmt->execute([$userId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        return $row ? (int) $row['id'] : null;
    }
}
