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

// Security headers: API responses may contain credentials or user-specific data.
ini_set('display_errors', '0');
if (PHP_SAPI !== 'cli') {
    set_exception_handler(function (Throwable $error): void {
        error_log('BiblioUniv unexpected ' . get_class($error) . ' at ' . basename($error->getFile()) . ':' . $error->getLine());
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode(['success' => false, 'message' => 'Une erreur inattendue est survenue. Veuillez réessayer.'], JSON_UNESCAPED_UNICODE);
    });
}
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');
// Origines autorisées pour CORS (local dev + production Vercel)
$allowedOrigins = [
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
    } elseif (!$isHttps && preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
        $originAllowed = true;
    }
}

if ($originAllowed) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}

header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Biblio-Request');

// Reject untrusted browser origins, including credentialed preflight requests.
function rejectRequest(int $status, string $message): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'CLI';
if ($origin !== '' && !$originAllowed) {
    rejectRequest(403, 'Origine non autorisée.');
}
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
// A non-simple request header plus exact CORS allowlisting protects cookie-authenticated
// mutations from cross-site HTML forms. All first-party API writes send this header.
if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)
    && ($_SERVER['HTTP_X_BIBLIO_REQUEST'] ?? '') !== '1') {
    rejectRequest(403, 'Requête non autorisée.');
}
if (PHP_SAPI !== 'cli' && !defined('BIBLIO_PUBLIC_READ') && session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '1800');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
    $now = time();
    if (isset($_SESSION['user']) &&
        ($now - (int) ($_SESSION['last_activity'] ?? 0) > 1800
         || $now - (int) ($_SESSION['login_at'] ?? 0) > 43200)) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    if (isset($_SESSION['user'])) {
        $_SESSION['last_activity'] = $now;
    }
}
