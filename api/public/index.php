<?php
/**
 * Punto de entrada de la API: config, autoload, CORS, rutas y despacho.
 */

// Constantes de BD, CORS y path base.
require_once dirname(__DIR__) . '/src/Config/config.php';

// Peticiones JSON y cadenas PHP en UTF-8 (tildes, ñ, etc.).
if (function_exists('mb_internal_encoding')) {
    mb_internal_encoding('UTF-8');
}

/**
 * Autoload: carga clases del namespace App\ desde src/.
 */
spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (strpos($class, $prefix) !== 0) {
        return; // No es una clase de la app (p. ej. PDO).
    }

    $relative_class = substr($class, strlen($prefix));
    $file = dirname(__DIR__) . '/src/' . str_replace('\\', DIRECTORY_SEPARATOR, $relative_class) . '.php';

    if (is_file($file)) {
        require_once $file;
    }
});

/**
 * CORS preflight: el navegador envía OPTIONS antes de POST/GET desde otro origen.
 */
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    header('Access-Control-Allow-Origin: ' . (defined('CORS_ORIGIN') ? CORS_ORIGIN : '*'));
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Auth-User');
    http_response_code(204);
    exit;
}

use App\Core\Auth;
use App\Core\Router;
use App\Controllers\AdminController;
use App\Controllers\AuthController;
use App\Controllers\ClientController;
use App\Controllers\TrainerController;

$router = new Router();

// --- Rutas ---
// roles vacío = solo hace falta estar logueado (cualquier rol).
$router->post('/auth/login', [AuthController::class, 'login']);

$router->get('/auth/me', [AuthController::class, 'me'], ['roles' => []]);

// roles ['admin'] = solo administradores.
$router->get('/admin/trainers', [AdminController::class, 'trainers'], ['roles' => ['admin']]);
$router->post('/admin/trainers', [AdminController::class, 'createTrainer'], ['roles' => ['admin']]);
$router->post('/admin/trainers/update', [AdminController::class, 'updateTrainer'], ['roles' => ['admin']]);
$router->post('/admin/clients', [AdminController::class, 'createClient'], ['roles' => ['admin']]);
$router->get('/admin/clients', [AdminController::class, 'clients'], ['roles' => ['admin']]);
$router->post('/admin/clients/reassign', [AdminController::class, 'reassignClient'], ['roles' => ['admin']]);
$router->post('/admin/clients/update', [AdminController::class, 'updateClient'], ['roles' => ['admin']]);
$router->post('/admin/clients/delete', [AdminController::class, 'deleteClient'], ['roles' => ['admin']]);
$router->post('/admin/trainers/delete', [AdminController::class, 'deleteTrainer'], ['roles' => ['admin']]);
$router->get('/trainer/clients', [TrainerController::class, 'clients'], ['roles' => ['trainer']]);
$router->get('/trainer/client-progress', [TrainerController::class, 'clientProgress'], ['roles' => ['trainer']]);
$router->post('/trainer/client-progress', [TrainerController::class, 'clientProgressCreate'], ['roles' => ['trainer']]);
$router->get('/trainer/client-exercises', [TrainerController::class, 'clientExercises'], ['roles' => ['trainer']]);
$router->post('/trainer/client-exercises', [TrainerController::class, 'clientExercisesCreate'], ['roles' => ['trainer']]);
$router->post('/trainer/client-exercises/update', [TrainerController::class, 'clientExercisesUpdate'], ['roles' => ['trainer']]);
$router->post('/trainer/client-exercises/delete', [TrainerController::class, 'clientExercisesDelete'], ['roles' => ['trainer']]);
$router->get('/trainer/client-recipes', [TrainerController::class, 'clientRecipes'], ['roles' => ['trainer']]);
$router->post('/trainer/client-recipes', [TrainerController::class, 'clientRecipesCreate'], ['roles' => ['trainer']]);
$router->post('/trainer/client-recipes/update', [TrainerController::class, 'clientRecipesUpdate'], ['roles' => ['trainer']]);
$router->post('/trainer/client-recipes/delete', [TrainerController::class, 'clientRecipesDelete'], ['roles' => ['trainer']]);
$router->get('/client/dashboard', [ClientController::class, 'dashboard'], ['roles' => ['client']]);
$router->get('/client/progress', [ClientController::class, 'progressList'], ['roles' => ['client']]);
$router->post('/client/progress', [ClientController::class, 'progressCreate'], ['roles' => ['client']]);
$router->get('/client/exercises', [ClientController::class, 'exercises'], ['roles' => ['client']]);
$router->get('/client/recipes', [ClientController::class, 'recipes'], ['roles' => ['client']]);

/**
 * Restaura el usuario desde la cabecera X-Auth-User (base64) que envía el frontend.
 */
$encoded_user = $_SERVER['HTTP_X_AUTH_USER'] ?? '';
if ($encoded_user !== '') {
    $decoded_json = base64_decode($encoded_user, true);
    if (false !== $decoded_json) {
        $user = json_decode($decoded_json, true);
        if (is_array($user) && isset($user['id'], $user['email'], $user['role'])) {
            Auth::setUser($user);
        }
    }
}

// Despacha la ruta o devuelve 404.
// try/catch global: errores no controlados (p. ej. PDO) salen como JSON con CORS, no como HTML 500.
try {
    $router->dispatch();
} catch ( \Throwable $e ) {
    \App\Core\Response::error('Error interno del servidor', 500);
}
