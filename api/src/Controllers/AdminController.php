<?php
/**
 * Endpoints del rol admin: entrenadores y clientes.
 */

namespace App\Controllers;

use App\Core\Password;
use App\Core\Response;
use App\Db\Database;

class AdminController
{
    /**
     * Lista entrenadores con email (JOIN users). El Router ya comprueba rol admin.
     */
    public function trainers(array $request): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->query('
            SELECT t.id, t.name, t.phone, t.created_at, u.email
            FROM trainers t
            INNER JOIN users u ON u.id = t.user_id
            ORDER BY t.name
        ');
        $trainers = $stmt->fetchAll();

        Response::success(['trainers' => $trainers]);
    }

    /**
     * Actualiza nombre y teléfono de un entrenador.
     */
    public function updateTrainer(array $request): void
    {
        $body       = $request['body'];
        $trainer_id = isset($body['trainer_id']) ? (int) $body['trainer_id'] : 0;
        $name       = isset($body['name']) ? trim((string) $body['name']) : '';
        $phone      = isset($body['phone']) ? trim((string) $body['phone']) : '';

        if ( $trainer_id <= 0 || $name === '' ) {
            Response::error('Entrenador y nombre son obligatorios', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE id = ? LIMIT 1');
        $stmt->execute([$trainer_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El entrenador no existe', 404);
            return;
        }

        $stmt = $pdo->prepare('UPDATE trainers SET name = ?, phone = ? WHERE id = ?');
        $stmt->execute([$name, $phone !== '' ? $phone : null, $trainer_id]);

        Response::success(['message' => 'Entrenador actualizado correctamente']);
    }

    /**
     * Lista clientes con email y nombre del entrenador asignado.
     */
    public function clients(array $request): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->query('
            SELECT c.id, c.name, c.phone, u.email, c.trainer_id, t.name AS trainer_name
            FROM clients c
            INNER JOIN users u ON u.id = c.user_id
            INNER JOIN trainers t ON t.id = c.trainer_id
            ORDER BY c.name
        ');
        $clients = $stmt->fetchAll();

        Response::success(['clients' => $clients]);
    }

    /**
     * Alta de entrenador: insert en users (trainer) y trainers.
     * Transacción: users + trainers se insertan juntos o ninguno.
     */
    public function createTrainer(array $request): void
    {
        $body     = $request['body'];
        $name     = isset($body['name']) ? trim((string) $body['name']) : '';
        $email    = isset($body['email']) ? trim((string) $body['email']) : '';
        $phone    = isset($body['phone']) ? trim((string) $body['phone']) : '';
        $password = $body['password'] ?? '';

        if ( $name === '' || $email === '' || $password === '' ) {
            Response::error('Nombre, email y contraseña son obligatorios', 400);
            return;
        }

        if ( ! filter_var($email, FILTER_VALIDATE_EMAIL) ) {
            Response::error('El formato del email no es válido', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        if ( $stmt->fetch() ) {
            Response::error('Ya existe un usuario con ese email', 409);
            return;
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)');
            $stmt->execute([$email, Password::hash($password), 'trainer']);
            $user_id = (int) $pdo->lastInsertId();

            $stmt = $pdo->prepare('INSERT INTO trainers (user_id, name, phone) VALUES (?, ?, ?)');
            $stmt->execute([$user_id, $name, $phone !== '' ? $phone : null]);

            $pdo->commit();
            Response::success(['message' => 'Entrenador creado correctamente'], 201);
        } catch (\PDOException $e) {
            $pdo->rollBack();
            Response::error('Error al crear el entrenador', 500);
        }
    }

    /**
     * Alta de cliente: insert en users (client) y clients con trainer_id.
     * Transacción: users + clients, igual que createTrainer.
     */
    public function createClient(array $request): void
    {
        $body       = $request['body'];
        $name       = isset($body['name']) ? trim((string) $body['name']) : '';
        $email      = isset($body['email']) ? trim((string) $body['email']) : '';
        $phone      = isset($body['phone']) ? trim((string) $body['phone']) : '';
        $password   = $body['password'] ?? '';
        $trainer_id = isset($body['trainer_id']) ? (int) $body['trainer_id'] : 0;

        if ( $name === '' || $email === '' || $password === '' || $trainer_id <= 0 ) {
            Response::error('Nombre, email, contraseña y entrenador son obligatorios', 400);
            return;
        }

        if ( ! filter_var($email, FILTER_VALIDATE_EMAIL) ) {
            Response::error('El formato del email no es válido', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        if ( $stmt->fetch() ) {
            Response::error('Ya existe un usuario con ese email', 409);
            return;
        }

        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE id = ? LIMIT 1');
        $stmt->execute([$trainer_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El entrenador seleccionado no existe', 400);
            return;
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)');
            $stmt->execute([$email, Password::hash($password), 'client']);
            $user_id = (int) $pdo->lastInsertId();

            $stmt = $pdo->prepare('INSERT INTO clients (user_id, trainer_id, name, phone) VALUES (?, ?, ?, ?)');
            $stmt->execute([$user_id, $trainer_id, $name, $phone !== '' ? $phone : null]);

            $pdo->commit();
            Response::success(['message' => 'Cliente creado correctamente'], 201);
        } catch (\PDOException $e) {
            $pdo->rollBack();
            Response::error('Error al crear el cliente', 500);
        }
    }

    /**
     * Actualiza nombre, teléfono y entrenador de un cliente.
     */
    public function updateClient(array $request): void
    {
        $body       = $request['body'];
        $client_id  = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $name       = isset($body['name']) ? trim((string) $body['name']) : '';
        $phone      = isset($body['phone']) ? trim((string) $body['phone']) : '';
        $trainer_id = isset($body['trainer_id']) ? (int) $body['trainer_id'] : 0;

        if ( $client_id <= 0 || $name === '' || $trainer_id <= 0 ) {
            Response::error('Cliente, nombre y entrenador son obligatorios', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM clients WHERE id = ? LIMIT 1');
        $stmt->execute([$client_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El cliente no existe', 404);
            return;
        }

        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE id = ? LIMIT 1');
        $stmt->execute([$trainer_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El entrenador seleccionado no existe', 400);
            return;
        }

        $stmt = $pdo->prepare('UPDATE clients SET name = ?, phone = ?, trainer_id = ? WHERE id = ?');
        $stmt->execute([$name, $phone !== '' ? $phone : null, $trainer_id, $client_id]);

        Response::success(['message' => 'Cliente actualizado correctamente']);
    }

    /**
     * Borra cliente en clients y users. Progreso/ejercicios/recetas caen por CASCADE.
     */
    public function deleteClient(array $request): void
    {
        $body      = $request['body'];
        $client_id = isset($body['client_id']) ? (int) $body['client_id'] : 0;

        if ( $client_id <= 0 ) {
            Response::error('Cliente es obligatorio', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT user_id FROM clients WHERE id = ? LIMIT 1');
        $stmt->execute([$client_id]);
        $client = $stmt->fetch();
        if ( ! $client ) {
            Response::error('El cliente no existe', 404);
            return;
        }
        $user_id = (int) $client['user_id'];

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('DELETE FROM clients WHERE id = ?');
            $stmt->execute([$client_id]);

            $stmt = $pdo->prepare('DELETE FROM users WHERE id = ?');
            $stmt->execute([$user_id]);

            $pdo->commit();
            Response::success(['message' => 'Cliente eliminado correctamente']);
        } catch (\PDOException $e) {
            $pdo->rollBack();
            Response::error('Error al eliminar el cliente', 500);
        }
    }

    /**
     * Borra entrenador solo si no tiene clientes; si no, responde 409.
     */
    public function deleteTrainer(array $request): void
    {
        $body       = $request['body'];
        $trainer_id = isset($body['trainer_id']) ? (int) $body['trainer_id'] : 0;

        if ( $trainer_id <= 0 ) {
            Response::error('Entrenador es obligatorio', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT user_id FROM trainers WHERE id = ? LIMIT 1');
        $stmt->execute([$trainer_id]);
        $trainer = $stmt->fetch();
        if ( ! $trainer ) {
            Response::error('El entrenador no existe', 404);
            return;
        }
        $user_id = (int) $trainer['user_id'];

        $stmt = $pdo->prepare('SELECT COUNT(*) AS total FROM clients WHERE trainer_id = ?');
        $stmt->execute([$trainer_id]);
        $row = $stmt->fetch();
        $assigned = (int) ( $row['total'] ?? 0 );
        if ( $assigned > 0 ) {
            Response::error('No se puede eliminar el entrenador porque tiene clientes asignados. Reasigna o elimina primero sus clientes.', 409);
            return;
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('DELETE FROM trainers WHERE id = ?');
            $stmt->execute([$trainer_id]);

            $stmt = $pdo->prepare('DELETE FROM users WHERE id = ?');
            $stmt->execute([$user_id]);

            $pdo->commit();
            Response::success(['message' => 'Entrenador eliminado correctamente']);
        } catch (\PDOException $e) {
            $pdo->rollBack();
            Response::error('Error al eliminar el entrenador', 500);
        }
    }

    /**
     * Cambia el entrenador asignado a un cliente (clients.trainer_id).
     */
    public function reassignClient(array $request): void
    {
        $body       = $request['body'];
        $client_id  = isset($body['client_id']) ? (int) $body['client_id'] : 0;
        $trainer_id = isset($body['trainer_id']) ? (int) $body['trainer_id'] : 0;

        if ( $client_id <= 0 || $trainer_id <= 0 ) {
            Response::error('Cliente y entrenador son obligatorios', 400);
            return;
        }

        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id FROM clients WHERE id = ? LIMIT 1');
        $stmt->execute([$client_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El cliente no existe', 404);
            return;
        }

        $stmt = $pdo->prepare('SELECT id FROM trainers WHERE id = ? LIMIT 1');
        $stmt->execute([$trainer_id]);
        if ( ! $stmt->fetch() ) {
            Response::error('El entrenador seleccionado no existe', 400);
            return;
        }

        $stmt = $pdo->prepare('UPDATE clients SET trainer_id = ? WHERE id = ?');
        $stmt->execute([$trainer_id, $client_id]);

        Response::success(['message' => 'Entrenador reasignado correctamente']);
    }
}
