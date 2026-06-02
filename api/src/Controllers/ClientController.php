<?php
/**
 * Endpoints del rol client: dashboard, progreso, ejercicios y recetas (solo lectura en listados).
 */

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Response;
use App\Db\Database;
use App\Repositories\ClientRepository;
use App\Services\ClientExercisesService;
use App\Services\ClientProgressService;
use App\Services\ClientRecipesService;

class ClientController
{
    /** GET dashboard: perfil del cliente y datos del entrenador (WhatsApp). */
    public function dashboard(array $request): void
    {
        $user   = Auth::user();
        $userId = $user['id'];

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            SELECT c.id, c.name, c.phone, c.trainer_id, t.name AS trainer_name, t.phone AS trainer_phone
            FROM clients c
            INNER JOIN trainers t ON t.id = c.trainer_id
            WHERE c.user_id = ?
            LIMIT 1
        '
        );
        $stmt->execute([$userId]);
        $client = $stmt->fetch();

        if ( ! $client ) {
            Response::success([
                'user'    => $user,
                'client'  => null,
                'message' => 'Perfil de cliente no encontrado',
            ]);
            return;
        }

        Response::success([
            'user'    => $user,
            'client'  => $client,
            'summary' => [
                'message' => 'Seguimiento de peso disponible en /client/progress.',
            ],
        ]);
    }

    /** GET progress: historial de mediciones. */
    public function progressList(array $request): void
    {
        $clientId = $this->currentClientInternalId();
        $entries  = ( new ClientProgressService() )->listEntries($clientId);
        Response::success(['entries' => $entries]);
    }

    /** POST progress: valida e inserta en client_progress. */
    public function progressCreate(array $request): void
    {
        $clientId = $this->currentClientInternalId();
        $result   = ( new ClientProgressService() )->createEntry($clientId, $request['body']);

        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']], 201);
    }

    /** GET exercises: listado solo lectura. */
    public function exercises(array $request): void
    {
        $clientId = $this->currentClientInternalId();
        $entries  = ( new ClientExercisesService() )->listEntries($clientId);
        Response::success(['entries' => $entries]);
    }

    /** GET recipes: listado solo lectura. */
    public function recipes(array $request): void
    {
        $clientId = $this->currentClientInternalId();
        $entries  = ( new ClientRecipesService() )->listEntries($clientId);
        Response::success(['entries' => $entries]);
    }

    /** Obtiene clients.id a partir del user_id en Auth. */
    private function currentClientInternalId(): ?int
    {
        $user = Auth::user();
        
        if ( ! isset($user['id']) ) {
            return null;
        }

        return ( new ClientRepository() )->findIdByUserId((int) $user['id']);
    }
}
