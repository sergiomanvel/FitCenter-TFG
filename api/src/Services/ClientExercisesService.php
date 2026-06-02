<?php
/**
 * Ejercicios asignados (client_exercises): validación y CRUD en BD.
 * El controlador traduce ok/error a Response::success/error.
 */

namespace App\Services;

use App\Db\Database;
use PDO;

class ClientExercisesService
{
    private const NAME_MAX      = 150;
    private const GROUP_MAX     = 80;
    private const IMAGE_URL_MAX = 500;
    private const NOTES_MAX     = 500;

    /** Lista ejercicios del cliente (más recientes primero). */
    public function listEntries(?int $clientId): array
    {
        if ( null === $clientId ) {
            return [];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            SELECT id, client_id, name, muscle_group, image_url, series_count, reps, rest_seconds, notes, created_at
            FROM client_exercises
            WHERE client_id = ?
            ORDER BY created_at DESC, id DESC
        '
        );
        $stmt->execute([$clientId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $out = [];
        foreach ( $rows as $row ) {
            $out[] = [
                'id'           => (int) $row['id'],
                'client_id'    => (int) $row['client_id'],
                'name'         => $row['name'],
                'muscle_group' => $row['muscle_group'],
                'image_url'    => $row['image_url'],
                'series_count' => (int) $row['series_count'],
                'reps'         => (int) $row['reps'],
                'rest_seconds' => (int) $row['rest_seconds'],
                'notes'        => $row['notes'],
                'created_at'   => $row['created_at'],
            ];
        }

        return $out;
    }

    /**
     * Inserta un ejercicio nuevo para el cliente.
     *
     * @return array{ok: true, entry: array}|array{ok: false, error: string, code: int}
     */
    public function createEntry(?int $clientId, array $body): array
    {
        if ( null === $clientId ) {
            return ['ok' => false, 'error' => 'Cliente no encontrado', 'code' => 404];
        }

        $validated = $this->validateBody($body);
        if ( ! $validated['ok'] ) {
            return $validated;
        }
        $values = $validated['values'];

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            INSERT INTO client_exercises
                (client_id, name, muscle_group, image_url, series_count, reps, rest_seconds, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        '
        );
        $stmt->execute([
            $clientId,
            $values['name'], $values['muscle_group'],
            $values['image_url'],
            $values['series_count'], $values['reps'], $values['rest_seconds'],
            $values['notes'],
        ]);

        $newId = (int) $pdo->lastInsertId();

        $entry = [
            'id'           => $newId,
            'client_id'    => $clientId,
            'name'         => $values['name'],
            'muscle_group' => $values['muscle_group'],
            'image_url'    => $values['image_url'],
            'series_count' => $values['series_count'],
            'reps'         => $values['reps'],
            'rest_seconds' => $values['rest_seconds'],
            'notes'        => $values['notes'],
        ];

        return ['ok' => true, 'entry' => $entry];
    }

    /**
     * Actualiza un ejercicio; comprueba que pertenece al cliente.
     *
     * @return array{ok: true, entry: array}|array{ok: false, error: string, code: int}
     */
    public function updateEntry(?int $clientId, int $exerciseId, array $body): array
    {
        if ( null === $clientId || $exerciseId <= 0 ) {
            return ['ok' => false, 'error' => 'Datos no válidos', 'code' => 400];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM client_exercises WHERE id = ? AND client_id = ? LIMIT 1');
        $stmt->execute([$exerciseId, $clientId]);
        if ( ! $stmt->fetch() ) {
            return ['ok' => false, 'error' => 'Ejercicio no encontrado', 'code' => 404];
        }

        $validated = $this->validateBody($body);
        if ( ! $validated['ok'] ) {
            return $validated;
        }
        $values = $validated['values'];

        $stmt = $pdo->prepare(
            '
            UPDATE client_exercises
            SET name = ?, muscle_group = ?, image_url = ?, series_count = ?, reps = ?, rest_seconds = ?, notes = ?
            WHERE id = ? AND client_id = ?
        '
        );
        $stmt->execute([
            $values['name'], $values['muscle_group'],
            $values['image_url'],
            $values['series_count'], $values['reps'], $values['rest_seconds'],
            $values['notes'],
            $exerciseId, $clientId,
        ]);

        $entry = [
            'id'           => $exerciseId,
            'client_id'    => $clientId,
            'name'         => $values['name'],
            'muscle_group' => $values['muscle_group'],
            'image_url'    => $values['image_url'],
            'series_count' => $values['series_count'],
            'reps'         => $values['reps'],
            'rest_seconds' => $values['rest_seconds'],
            'notes'        => $values['notes'],
        ];

        return ['ok' => true, 'entry' => $entry];
    }

    /**
     * Elimina un ejercicio del cliente.
     *
     * @return array{ok: true}|array{ok: false, error: string, code: int}
     */
    public function deleteEntry(?int $clientId, int $exerciseId): array
    {
        if ( null === $clientId || $exerciseId <= 0 ) {
            return ['ok' => false, 'error' => 'Datos no válidos', 'code' => 400];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM client_exercises WHERE id = ? AND client_id = ?');
        $stmt->execute([$exerciseId, $clientId]);

        if ( $stmt->rowCount() === 0 ) {
            return ['ok' => false, 'error' => 'Ejercicio no encontrado', 'code' => 404];
        }

        return ['ok' => true];
    }

    /**
     * Validaciones comunes para create/update.
     *
     * @return array{ok: true, values: array}|array{ok: false, error: string, code: int}
     */
    private function validateBody(array $body): array
    {
        $name         = isset($body['name']) ? trim((string) $body['name']) : '';
        $muscle_group = isset($body['muscle_group']) ? trim((string) $body['muscle_group']) : '';

        if ( '' === $name ) {
            return ['ok' => false, 'error' => 'El nombre del ejercicio es obligatorio', 'code' => 400];
        }
        if ( strlen($name) > self::NAME_MAX ) {
            return ['ok' => false, 'error' => 'El nombre es demasiado largo', 'code' => 400];
        }

        if ( '' === $muscle_group ) {
            return ['ok' => false, 'error' => 'El grupo muscular es obligatorio', 'code' => 400];
        }
        if ( strlen($muscle_group) > self::GROUP_MAX ) {
            return ['ok' => false, 'error' => 'El grupo muscular es demasiado largo', 'code' => 400];
        }

        $series_count = filter_var($body['series_count'] ?? null, FILTER_VALIDATE_INT);
        if ( false === $series_count || $series_count <= 0 || $series_count > 30 ) {
            return ['ok' => false, 'error' => 'Series no válidas (entero entre 1 y 30)', 'code' => 400];
        }

        $reps = filter_var($body['reps'] ?? null, FILTER_VALIDATE_INT);
        if ( false === $reps || $reps <= 0 || $reps > 200 ) {
            return ['ok' => false, 'error' => 'Repeticiones no válidas (entero entre 1 y 200)', 'code' => 400];
        }

        $rest_seconds = filter_var($body['rest_seconds'] ?? null, FILTER_VALIDATE_INT);
        if ( false === $rest_seconds || $rest_seconds < 0 || $rest_seconds > 600 ) {
            return ['ok' => false, 'error' => 'Descanso no válido (entero entre 0 y 600 segundos)', 'code' => 400];
        }

        $notes_raw = isset($body['notes']) ? trim((string) $body['notes']) : '';
        if ( strlen($notes_raw) > self::NOTES_MAX ) {
            return ['ok' => false, 'error' => 'Las notas son demasiado largas', 'code' => 400];
        }
        $notes = '' === $notes_raw ? null : $notes_raw;

        // image_url opcional; rechaza prefijos peligrosos (javascript:, data:, etc.).
        $image_url_raw = isset($body['image_url']) ? trim((string) $body['image_url']) : '';
        if ( '' !== $image_url_raw ) {
            if ( strlen($image_url_raw) > self::IMAGE_URL_MAX ) {
                return ['ok' => false, 'error' => 'La URL de la imagen es demasiado larga', 'code' => 400];
            }
            $lower = strtolower($image_url_raw);
            foreach ( ['javascript:', 'data:', 'vbscript:', 'file:'] as $prefix ) {
                if ( str_starts_with($lower, $prefix) ) {
                    return ['ok' => false, 'error' => 'La URL de la imagen no es válida', 'code' => 400];
                }
            }
        }
        $image_url = '' === $image_url_raw ? null : $image_url_raw;

        return [
            'ok' => true,
            'values' => [
                'name'         => $name,
                'muscle_group' => $muscle_group,
                'image_url'    => $image_url,
                'series_count' => (int) $series_count,
                'reps'         => (int) $reps,
                'rest_seconds' => (int) $rest_seconds,
                'notes'        => $notes,
            ],
        ];
    }
}
