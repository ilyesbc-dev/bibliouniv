<?php
/**
 * BiblioUniv - Authentification : Déconnexion (POST)
 * Endpoint: /backend/auth/logout.php
 */

require_once __DIR__ . '/../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'],
        'domain' => $params['domain'],
        'secure' => $params['secure'],
        'httponly' => true,
        'samesite' => $params['samesite'],
    ]);
}

session_destroy();

jsonResponse([
    'success' => true,
    'message' => 'Déconnexion réussie.',
]);
