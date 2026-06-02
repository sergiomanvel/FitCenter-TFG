<?php
/**
 * Respuestas JSON con formato común: { ok, data } o { ok, error }.
 * Incluye cabeceras CORS para que el frontend pueda leer la respuesta.
 */

namespace App\Core;

final class Response
{
    /** Envía JSON con el código HTTP indicado. */
    public static function json($data, $code = 200): void
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        header('Access-Control-Allow-Origin: ' . (defined('CORS_ORIGIN') ? CORS_ORIGIN : '*'));
        $jsonFlags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;
        if (defined('JSON_INVALID_UTF8_SUBSTITUTE')) {
            $jsonFlags |= JSON_INVALID_UTF8_SUBSTITUTE;
        }
        echo json_encode($data, $jsonFlags);
    }

    /** Éxito: { "ok": true, "data": ... }. */
    public static function success($data, $code = 200): void
    {
        self::json(['ok' => true, 'data' => $data], $code);
    }

    /** Error: { "ok": false, "error": "..." }. */
    public static function error(string $message, $code = 400): void
    {
        self::json(['ok' => false, 'error' => $message], $code);
    }
}
