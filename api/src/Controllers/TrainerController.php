<?php
/**
 * Endpoints del rol trainer: clientes, progreso, ejercicios y recetas.
 */

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Response;
use App\Db\Database;
use App\Services\ClientExercisesService;
use App\Services\ClientProgressService;
use App\Services\ClientRecipesService;

class TrainerController
{
    /** Lista los clientes del entrenador logueado (JOIN con users para el email). */
    public function clients(array $request): void
    {
        $user = Auth::user();
        $userId = $user['id'];

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE user_id = ? LIMIT 1');
        $stmt->execute([$userId]);
        $trainer = $stmt->fetch();

        if ( ! $trainer ) {
            Response::success(['clients' => []]);
            return;
        }

        $trainerId = (int) $trainer['id'];
        $stmt = $pdo->prepare('
            SELECT c.id, c.name, c.phone, c.created_at, u.email
            FROM clients c
            INNER JOIN users u ON u.id = c.user_id
            WHERE c.trainer_id = ?
            ORDER BY c.name
        ');
        $stmt->execute([$trainerId]);
        $clients = $stmt->fetchAll();

        Response::success(['clients' => $clients]);
    }

    /**
     * Historial de progreso de un cliente del trainer (?client_id=).
     */
    public function clientProgress(array $request): void
    {
        $client_id = isset($request['query']['client_id']) ? (int) $request['query']['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $entries = ( new ClientProgressService() )->listEntries($client_id);
        Response::success(['entries' => $entries]);
    }

    /**
     * Registra una medición para un cliente del trainer (body con client_id).
     */
    public function clientProgressCreate(array $request): void
    {
        $body      = $request['body'];
        $client_id = isset($body['client_id']) ? (int) $body['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientProgressService() )->createEntry($client_id, $body);

        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']], 201);
    }

    /**
     * GET /trainer/client-exercises?client_id=...
     */
    public function clientExercises(array $request): void
    {
        $client_id = isset($request['query']['client_id']) ? (int) $request['query']['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $entries = ( new ClientExercisesService() )->listEntries($client_id);
        Response::success(['entries' => $entries]);
    }

    /**
     * POST /trainer/client-exercises — alta de ejercicio.
     */
    public function clientExercisesCreate(array $request): void
    {
        $body      = $request['body'];
        $client_id = isset($body['client_id']) ? (int) $body['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientExercisesService() )->createEntry($client_id, $body);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']], 201);
    }

    /**
     * POST /trainer/client-exercises/update
     */
    public function clientExercisesUpdate(array $request): void
    {
        $body         = $request['body'];
        $client_id    = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $exercise_id  = isset($body['exercise_id']) ? (int) $body['exercise_id'] : 0;

        if ( $client_id <= 0 || $exercise_id <= 0 ) {
            Response::error('client_id y exercise_id son obligatorios', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientExercisesService() )->updateEntry($client_id, $exercise_id, $body);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']]);
    }

    /**
     * POST /trainer/client-exercises/delete
     */
    public function clientExercisesDelete(array $request): void
    {
        $body         = $request['body'];
        $client_id    = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $exercise_id  = isset($body['exercise_id']) ? (int) $body['exercise_id'] : 0;

        if ( $client_id <= 0 || $exercise_id <= 0 ) {
            Response::error('client_id y exercise_id son obligatorios', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientExercisesService() )->deleteEntry($client_id, $exercise_id);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['message' => 'Ejercicio eliminado']);
    }

    /**
     * GET /trainer/client-recipes?client_id=...
     */
    public function clientRecipes(array $request): void
    {
        $client_id = isset($request['query']['client_id']) ? (int) $request['query']['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $entries = ( new ClientRecipesService() )->listEntries($client_id);
        Response::success(['entries' => $entries]);
    }

    /**
     * POST /trainer/client-recipes — alta de receta.
     */
    public function clientRecipesCreate(array $request): void
    {
        $body      = $request['body'];
        $client_id = isset($body['client_id']) ? (int) $body['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('client_id es obligatorio', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientRecipesService() )->createEntry($client_id, $body);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']], 201);
    }

    /**
     * POST /trainer/client-recipes/update
     */
    public function clientRecipesUpdate(array $request): void
    {
        $body       = $request['body'];
        $client_id  = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $recipe_id  = isset($body['recipe_id']) ? (int) $body['recipe_id'] : 0;

        if ( $client_id <= 0 || $recipe_id <= 0 ) {
            Response::error('client_id y recipe_id son obligatorios', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientRecipesService() )->updateEntry($client_id, $recipe_id, $body);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['entry' => $result['entry']]);
    }

    /**
     * POST /trainer/client-recipes/delete
     */
    public function clientRecipesDelete(array $request): void
    {
        $body       = $request['body'];
        $client_id  = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $recipe_id  = isset($body['recipe_id']) ? (int) $body['recipe_id'] : 0;

        if ( $client_id <= 0 || $recipe_id <= 0 ) {
            Response::error('client_id y recipe_id son obligatorios', 400);
            return;
        }

        $check = $this->ensureClientBelongsToTrainer($client_id);
        if ( ! $check['ok'] ) {
            Response::error($check['error'], $check['code']);
            return;
        }

        $result = ( new ClientRecipesService() )->deleteEntry($client_id, $recipe_id);
        if ( ! $result['ok'] ) {
            Response::error($result['error'], $result['code']);
            return;
        }

        Response::success(['message' => 'Receta eliminada']);
    }

    /** Comprueba que el cliente existe y pertenece al entrenador logueado. */
    private function ensureClientBelongsToTrainer(int $client_id): array
    {
        $user = Auth::user();
        $pdo  = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE user_id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
        $trainer = $stmt->fetch();

        if ( ! $trainer ) {
            return ['ok' => false, 'error' => 'No tienes ficha de entrenador', 'code' => 403];
        }

        $stmt = $pdo->prepare('SELECT id FROM clients WHERE id = ? AND trainer_id = ? LIMIT 1');
        $stmt->execute([$client_id, $trainer['id']]);
        if ( ! $stmt->fetch() ) {
            return ['ok' => false, 'error' => 'Cliente no encontrado o no te pertenece', 'code' => 403];
        }

        return ['ok' => true];
    }
}
