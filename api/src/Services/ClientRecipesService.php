<?php
/**
 * Recetas asignadas (client_recipes): validación y CRUD en BD.
 * El controlador traduce ok/error a Response::success/error.
 */

namespace App\Services;

use App\Db\Database;
use PDO;

class ClientRecipesService
{
    private const NAME_MAX        = 150;
    private const MEAL_MAX        = 40;
    private const IMAGE_URL_MAX   = 500;
    private const DESCRIPTION_MAX = 800;
    private const INGREDIENTS_MAX = 1500;
    private const STEPS_MAX       = 2000;
    private const NOTES_MAX       = 500;

    /** Lista recetas del cliente (más recientes primero). */
    public function listEntries(?int $clientId): array
    {
        if ( null === $clientId ) {
            return [];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            SELECT id, client_id, name, meal_type, image_url, description, ingredients,
                   preparation_steps, notes, created_at
            FROM client_recipes
            WHERE client_id = ?
            ORDER BY created_at DESC, id DESC
        '
        );
        $stmt->execute([$clientId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $out = [];
        foreach ( $rows as $row ) {
            $out[] = [
                'id'                => (int) $row['id'],
                'client_id'         => (int) $row['client_id'],
                'name'              => $row['name'],
                'meal_type'         => $row['meal_type'],
                'image_url'         => $row['image_url'],
                'description'       => $row['description'],
                'ingredients'       => $row['ingredients'],
                'preparation_steps' => $row['preparation_steps'],
                'notes'             => $row['notes'],
                'created_at'        => $row['created_at'],
            ];
        }

        return $out;
    }

    /**
     * Inserta una receta nueva para el cliente.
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
            INSERT INTO client_recipes
                (client_id, name, meal_type, image_url, description, ingredients, preparation_steps, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        '
        );
        $stmt->execute([
            $clientId,
            $values['name'], $values['meal_type'],
            $values['image_url'],
            $values['description'], $values['ingredients'],
            $values['preparation_steps'],
            $values['notes'],
        ]);

        $newId = (int) $pdo->lastInsertId();

        $entry = [
            'id'                => $newId,
            'client_id'         => $clientId,
            'name'              => $values['name'],
            'meal_type'         => $values['meal_type'],
            'image_url'         => $values['image_url'],
            'description'       => $values['description'],
            'ingredients'       => $values['ingredients'],
            'preparation_steps' => $values['preparation_steps'],
            'notes'             => $values['notes'],
        ];

        return ['ok' => true, 'entry' => $entry];
    }

    /**
     * Actualiza una receta; comprueba que pertenece al cliente.
     *
     * @return array{ok: true, entry: array}|array{ok: false, error: string, code: int}
     */
    public function updateEntry(?int $clientId, int $recipeId, array $body): array
    {
        if ( null === $clientId || $recipeId <= 0 ) {
            return ['ok' => false, 'error' => 'Datos no válidos', 'code' => 400];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM client_recipes WHERE id = ? AND client_id = ? LIMIT 1');
        $stmt->execute([$recipeId, $clientId]);
        if ( ! $stmt->fetch() ) {
            return ['ok' => false, 'error' => 'Receta no encontrada', 'code' => 404];
        }

        $validated = $this->validateBody($body);
        if ( ! $validated['ok'] ) {
            return $validated;
        }
        $values = $validated['values'];

        $stmt = $pdo->prepare(
            '
            UPDATE client_recipes
            SET name = ?, meal_type = ?, image_url = ?, description = ?, ingredients = ?,
                preparation_steps = ?, notes = ?
            WHERE id = ? AND client_id = ?
        '
        );
        $stmt->execute([
            $values['name'], $values['meal_type'],
            $values['image_url'],
            $values['description'], $values['ingredients'],
            $values['preparation_steps'],
            $values['notes'],
            $recipeId, $clientId,
        ]);

        $entry = [
            'id'                => $recipeId,
            'client_id'         => $clientId,
            'name'              => $values['name'],
            'meal_type'         => $values['meal_type'],
            'image_url'         => $values['image_url'],
            'description'       => $values['description'],
            'ingredients'       => $values['ingredients'],
            'preparation_steps' => $values['preparation_steps'],
            'notes'             => $values['notes'],
        ];

        return ['ok' => true, 'entry' => $entry];
    }

    /**
     * Elimina una receta del cliente.
     *
     * @return array{ok: true}|array{ok: false, error: string, code: int}
     */
    public function deleteEntry(?int $clientId, int $recipeId): array
    {
        if ( null === $clientId || $recipeId <= 0 ) {
            return ['ok' => false, 'error' => 'Datos no válidos', 'code' => 400];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM client_recipes WHERE id = ? AND client_id = ?');
        $stmt->execute([$recipeId, $clientId]);

        if ( $stmt->rowCount() === 0 ) {
            return ['ok' => false, 'error' => 'Receta no encontrada', 'code' => 404];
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
        $name        = isset($body['name'])        ? trim((string) $body['name'])        : '';
        $meal_type   = isset($body['meal_type'])   ? trim((string) $body['meal_type'])   : '';
        $description = isset($body['description']) ? trim((string) $body['description']) : '';
        $ingredients = isset($body['ingredients']) ? trim((string) $body['ingredients']) : '';

        if ( '' === $name ) {
            return ['ok' => false, 'error' => 'El nombre de la receta es obligatorio', 'code' => 400];
        }
        if ( strlen($name) > self::NAME_MAX ) {
            return ['ok' => false, 'error' => 'El nombre es demasiado largo', 'code' => 400];
        }

        if ( '' === $meal_type ) {
            return ['ok' => false, 'error' => 'El tipo de comida es obligatorio', 'code' => 400];
        }
        if ( strlen($meal_type) > self::MEAL_MAX ) {
            return ['ok' => false, 'error' => 'El tipo de comida es demasiado largo', 'code' => 400];
        }

        if ( '' === $description ) {
            return ['ok' => false, 'error' => 'La descripción es obligatoria', 'code' => 400];
        }
        if ( strlen($description) > self::DESCRIPTION_MAX ) {
            return ['ok' => false, 'error' => 'La descripción es demasiado larga', 'code' => 400];
        }

        if ( '' === $ingredients ) {
            return ['ok' => false, 'error' => 'Los ingredientes son obligatorios', 'code' => 400];
        }
        if ( strlen($ingredients) > self::INGREDIENTS_MAX ) {
            return ['ok' => false, 'error' => 'La lista de ingredientes es demasiado larga', 'code' => 400];
        }

        $notes_raw = isset($body['notes']) ? trim((string) $body['notes']) : '';
        if ( strlen($notes_raw) > self::NOTES_MAX ) {
            return ['ok' => false, 'error' => 'Las notas son demasiado largas', 'code' => 400];
        }
        $notes = '' === $notes_raw ? null : $notes_raw;

        // image_url opcional; rechaza prefijos peligrosos.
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

        // preparation_steps opcional, un paso por línea.
        $steps_raw = isset($body['preparation_steps']) ? trim((string) $body['preparation_steps']) : '';
        if ( strlen($steps_raw) > self::STEPS_MAX ) {
            return ['ok' => false, 'error' => 'Los pasos de preparación son demasiado largos', 'code' => 400];
        }
        $preparation_steps = '' === $steps_raw ? null : $steps_raw;

        return [
            'ok' => true,
            'values' => [
                'name'              => $name,
                'meal_type'         => $meal_type,
                'image_url'         => $image_url,
                'description'       => $description,
                'ingredients'       => $ingredients,
                'preparation_steps' => $preparation_steps,
                'notes'             => $notes,
            ],
        ];
    }
}
