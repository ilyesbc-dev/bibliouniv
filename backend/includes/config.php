<?php
/**
 * BiblioUniv - Configuration générale & en-têtes CORS / Session
 * À inclure en premier dans chaque endpoint PHP.
 */

// Paramètres de connexion MySQL / MariaDB (XAMPP par défaut)
define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
define('DB_NAME', getenv('DB_NAME') ?: 'bibliouniv');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');
define('DB_CHARSET', 'utf8mb4');

// Règles métier de la bibliothèque
define('MAX_ACTIVE_ITEMS', 3);      // Max 3 emprunts + réservations actifs par étudiant
define('LOAN_DURATION_DAYS', 14);   // Durée standard d'un emprunt en jours
define('MAX_UPLOAD_SIZE', 2 * 1024 * 1024); // 2 Mo maximum pour les couvertures

// Chemin absolu vers le dossier des couvertures téléversées
define('UPLOAD_DIR', __DIR__ . '/../uploads/');

// Fuseau horaire par défaut
date_default_timezone_set('Africa/Algiers');

// Origines autorisées pour CORS (Vite dev server)
$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
} elseif ($origin && preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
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
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => false, // Passer à true en production HTTPS
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}
