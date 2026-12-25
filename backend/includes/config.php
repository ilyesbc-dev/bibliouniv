<?php
/**
 * BiblioUniv - Configuration générale & en-têtes CORS / Session
 * À inclure en premier dans chaque endpoint PHP.
 */

// Support automatique de DATABASE_URL (mysql://user:pass@host:port/dbname)
// ainsi que des variables DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASS.
$dbUrl = getenv('DATABASE_URL') ?: getenv('MYSQL_URL') ?: '';
$parsedDb = $dbUrl ? parse_url($dbUrl) : false;

define('DB_HOST', getenv('DB_HOST') ?: ($parsedDb['host'] ?? '127.0.0.1'));
define('DB_PORT', getenv('DB_PORT') ?: (isset($parsedDb['port']) ? (string) $parsedDb['port'] : '3306'));
define('DB_NAME', getenv('DB_NAME') ?: (isset($parsedDb['path']) ? ltrim($parsedDb['path'], '/') : 'bibliouniv'));
define('DB_USER', getenv('DB_USER') ?: (isset($parsedDb['user']) ? urldecode($parsedDb['user']) : 'root'));
define(
    'DB_PASS',
    getenv('DB_PASS') !== false
        ? getenv('DB_PASS')
        : (isset($parsedDb['pass']) ? urldecode($parsedDb['pass']) : '')
);
define('DB_CHARSET', 'utf8mb4');

// Règles métier de la bibliothèque
define('MAX_ACTIVE_ITEMS', 3);      // Max 3 emprunts + réservations actifs par étudiant
define('LOAN_DURATION_DAYS', 14);   // Durée standard d'un emprunt en jours
define('MAX_UPLOAD_SIZE', 2 * 1024 * 1024); // 2 Mo maximum pour les couvertures

// Chemin absolu vers le dossier des couvertures téléversées
define('UPLOAD_DIR', __DIR__ . '/../uploads/');

// Fuseau horaire par défaut
date_default_timezone_set('Africa/Algiers');

// Détection fiable de HTTPS (direct ou derrière un reverse proxy)
$isHttps = (
    (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
    || (($_SERVER['SERVER_PORT'] ?? '') === '443')
);

// Origines autorisées pour CORS (local dev + production Vercel)
$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost',
    'https://bibliouniv.vercel.app',
];

$extraOrigins = getenv('CORS_ORIGINS') ?: '';
if ($extraOrigins !== '') {
    foreach (explode(',', $extraOrigins) as $item) {
        $trimmed = rtrim(trim($item), '/');
        if ($trimmed !== '') {
            $allowedOrigins[] = $trimmed;
        }
    }
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$originAllowed = false;

if ($origin !== '') {
    if (in_array($origin, $allowedOrigins, true)) {
        $originAllowed = true;
    } elseif (preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
        $originAllowed = true;
    } elseif (preg_match('#^https://bibliouniv(-[a-z0-9-]+)?\.vercel\.app$#', $origin)) {
        $originAllowed = true;
    }
}

if ($originAllowed) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}

header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

// Répondre immédiatement aux requêtes préflight OPTIONS
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Configuration sécurisée des cookies de session PHP
// En HTTPS cross-site (Vercel <-> backend PHP), SameSite=None; Secure est requis
// pour que le navigateur transmette le cookie de session PHPSESSID.
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => $isHttps ? 'None' : 'Lax',
    ]);
    session_start();
}
