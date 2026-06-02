<?php
/**
 * Progreso del cliente (client_progress): validación e inserción.
 * No responde HTTP; devuelve arrays ok/error para el controlador.
 */

namespace App\Services;

use App\Db\Database;
use DateTime;
use PDO;

class ClientProgressService
{
    private const BODY_FIELDS = [
        'upper_arm_cm', 'chest_cm', 'stomach_cm',
        'waist_cm', 'hip_cm', 'glute_cm', 'thigh_cm',
    ];
    /** Mediciones ordenadas por fecha ascendente (útil para la gráfica). */
    public function listEntries(?int $clientId): array
    {
        if ( null === $clientId ) {
            return [];
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            SELECT id, measured_at, weight_kg, notes,
                   upper_arm_cm, chest_cm, stomach_cm,
                   waist_cm, hip_cm, glute_cm, thigh_cm
            FROM client_progress
            WHERE client_id = ?
            ORDER BY measured_at ASC, id ASC
        '
        );
        $stmt->execute([$clientId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $out = [];
        foreach ( $rows as $row ) {
            $entry = [
                'id'          => (int) $row['id'],
                'measured_at' => $row['measured_at'],
                'weight_kg'   => (float) $row['weight_kg'],
                'notes'       => $row['notes'],
            ];
            foreach ( self::BODY_FIELDS as $f ) {
                $entry[$f] = null !== $row[$f] ? (float) $row[$f] : null;
            }
            $out[] = $entry;
        }

        return $out;
    }

    /**
     * Valida el body e inserta una fila en client_progress.
     *
     * @return array{ok: true, entry: array}|array{ok: false, error: string, code: int}
     */
    public function createEntry(?int $clientId, array $body): array
    {
        if ( null === $clientId ) {
            return ['ok' => false, 'error' => 'Perfil de cliente no encontrado', 'code' => 404];
        }

        $weightCheck = $this->validateWeight($body);
        if ( ! $weightCheck['ok'] ) {
            return $weightCheck;
        }
        // Coincide con DECIMAL(5,2) en MySQL.
        $weightRounded = round($weightCheck['weight'], 2);

        $dateCheck = $this->validateMeasuredDate($body);
        if ( ! $dateCheck['ok'] ) {
            return $dateCheck;
        }
        $measuredAt = $dateCheck['measured_at'];

        $notes = isset($body['notes']) ? trim((string) $body['notes']) : '';
        $notesOrNull = '' === $notes ? null : $notes;

        $bodyMeasures = $this->extractBodyMeasures($body);
        if ( ! $bodyMeasures['ok'] ) {
            return $bodyMeasures;
        }
        $measures = $bodyMeasures['values'];

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            '
            INSERT INTO client_progress
                (client_id, measured_at, weight_kg, notes,
                 upper_arm_cm, chest_cm, stomach_cm, waist_cm, hip_cm, glute_cm, thigh_cm)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        '
        );
        $stmt->execute([
            $clientId, $measuredAt, $weightRounded, $notesOrNull,
            $measures['upper_arm_cm'], $measures['chest_cm'], $measures['stomach_cm'],
            $measures['waist_cm'], $measures['hip_cm'], $measures['glute_cm'], $measures['thigh_cm'],
        ]);

        $newId = (int) $pdo->lastInsertId();

        $entry = [
            'id'          => $newId,
            'measured_at' => $measuredAt,
            'weight_kg'   => $weightRounded,
            'notes'       => $notesOrNull,
        ];
        foreach ( self::BODY_FIELDS as $f ) {
            $entry[$f] = $measures[$f];
        }

        return ['ok' => true, 'entry' => $entry];
    }

    /**
     * Compruebo que venga peso, que sea número y que esté en rango razonable (30–250 kg).
     *
     * @return array{ok: true, weight: float}|array{ok: false, error: string, code: int}
     */
    private function validateWeight(array $body): array
    {
        // Clave presente y no vacía.
        if ( ! array_key_exists('weight_kg', $body) || $body['weight_kg'] === '' || null === $body['weight_kg'] ) {
            return ['ok' => false, 'error' => 'El peso (weight_kg) es obligatorio', 'code' => 400];
        }

        // filter_var devuelve false si no es número.
        $weight = filter_var($body['weight_kg'], FILTER_VALIDATE_FLOAT);

        if ( false === $weight || $weight < 30 || $weight > 250 ) {
            return ['ok' => false, 'error' => 'Peso no válido (usa un valor entre 30 y 250 kg)', 'code' => 400];
        }

        return ['ok' => true, 'weight' => $weight];
    }

    /**
     * Fecha en formato YYYY-MM-DD; si viene vacía uso la fecha de hoy (zona horaria del servidor).
     * No permito fechas futuras ni cadenas mal formadas (ej. 2025-13-40).
     *
     * @return array{ok: true, measured_at: string}|array{ok: false, error: string, code: int}
     */
    private function validateMeasuredDate(array $body): array
    {
        $measuredAt = isset($body['measured_at']) ? trim((string) $body['measured_at']) : '';
        if ( '' === $measuredAt ) {
            // Si no viene fecha, usa hoy.
            $measuredAt = ( new DateTime('today') )->format('Y-m-d');
        }

        // createFromFormat devuelve false si el formato no encaja.
        $dt = DateTime::createFromFormat('Y-m-d', $measuredAt);

        // Evita fechas mal formadas que PHP aceptaría de otra forma.
        if ( false === $dt || $dt->format('Y-m-d') !== $measuredAt ) {
            return ['ok' => false, 'error' => 'Fecha no válida (formato YYYY-MM-DD)', 'code' => 400];
        }

        $today = new DateTime('today');
        if ( $dt > $today ) {
            return ['ok' => false, 'error' => 'La fecha no puede ser futura', 'code' => 400];
        }

        return ['ok' => true, 'measured_at' => $measuredAt];
    }

    /**
     * Extraigo las medidas corporales del body. Cada campo es opcional;
     * si viene informado debe ser numérico y > 0 (rango razonable 1-300 cm).
     *
     * @return array{ok: true, values: array}|array{ok: false, error: string, code: int}
     */
    private function extractBodyMeasures(array $body): array
    {
        $labels = [
            'upper_arm_cm' => 'brazo superior',
            'chest_cm'     => 'pecho',
            'stomach_cm'   => 'estómago',
            'waist_cm'     => 'cintura',
            'hip_cm'       => 'cadera',
            'glute_cm'     => 'glúteo',
            'thigh_cm'     => 'muslo',
        ];

        $values = [];
        foreach ( self::BODY_FIELDS as $f ) {
            if ( ! isset($body[$f]) || $body[$f] === '' || null === $body[$f] ) {
                $values[$f] = null;
                continue;
            }
            $val = filter_var($body[$f], FILTER_VALIDATE_FLOAT);
            if ( false === $val || $val <= 0 || $val > 300 ) {
                $label = $labels[$f] ?? $f;
                return ['ok' => false, 'error' => "Medida de {$label} no válida (usa un valor entre 1 y 300 cm)", 'code' => 400];
            }
            $values[$f] = round($val, 1);
        }

        return ['ok' => true, 'values' => $values];
    }
}
