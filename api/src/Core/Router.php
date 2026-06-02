<?php
/**
 * Enlaza método HTTP + ruta con un controlador.
 * Si la ruta tiene 'roles', comprueba acceso antes de ejecutar el handler.
 */

namespace App\Core;

class Router
{
    /** Cada ruta: [método, path, handler, options]. */
    private $routes = [];

    /** Registra una ruta GET. options puede incluir ['roles' => ['admin']]. */
    public function get(string $path, $handler, array $options = []): self
    {
        $this->routes[] = ['GET', $this->normalizePath($path), $handler, $options];
        return $this;
    }

    /** Registra una ruta POST. */
    public function post(string $path, $handler, array $options = []): self
    {
        $this->routes[] = ['POST', $this->normalizePath($path), $handler, $options];
        return $this;
    }

    /** Busca la ruta que coincide y ejecuta su handler; si no hay, 404. */
    public function dispatch(): void
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $path = (string) parse_url($uri, PHP_URL_PATH);
        // Quita el prefijo de la API (/ProyectoTFG/api/public o /api).
        if ( defined('API_BASE_PATH') && API_BASE_PATH !== '' && strpos($path, API_BASE_PATH) === 0 ) {
            $path = substr($path, strlen(API_BASE_PATH));
        }
        $path = $this->normalizePath($path === '' ? '/' : $path);

        foreach ($this->routes as $route) {
            list($route_method, $route_path, $handler, $options) = $route;

            if ($route_method !== $method || $route_path !== $path) {
                continue;
            }

            $request = [
                'method' => $method,
                'path'   => $path,
                'query'  => $_GET,
                'body'   => $this->getBody(),
            ];

            $roles = $options['roles'] ?? null;
            if ($roles !== null) {
                if (!\App\Middleware\RequireAccess::check($request, $roles)) {
                    return; // RequireAccess ya envió 401 o 403.
                }
            }

            $this->invokeHandler($handler, $request);
            return;
        }

        Response::error('Ruta no encontrada', 404);
    }

    /** Normaliza el path: / al inicio y sin / al final. */
    private function normalizePath(string $path): string
    {
        $normalized = '/' . trim($path, '/');
        return $normalized === '/' ? '/' : $normalized;
    }

    /** Lee el cuerpo JSON de la petición (php://input). */
    private function getBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || $raw === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    /** Ejecuta [Clase, 'metodo'] o un callable. */
    private function invokeHandler($handler, array $request): void
    {
        if (is_array($handler)) {
            $controller = new $handler[0]();
            $method = $handler[1];
            $controller->{$method}($request);
            return;
        }
        $handler($request);
    }
}
