<?php
/**
 * BiblioUniv - Endpoint de vérification (Health Check)
 * Vérifie que PHP et la base MySQL répondent sans exposer de secrets.
 */

define('BIBLIO_PUBLIC_READ', true);
require_once __DIR__ . '/includes/helpers.php';

try {
    $pdo = getPDO();
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    jsonResponse([
        'success' => true,
        'service' => 'BiblioUniv API',
        'php' => PHP_VERSION,
        'database' => 'connected',
        'tables_count' => count($tables),
    ]);
} catch (Throwable $e) {
    jsonResponse([
        'success' => false,
        'service' => 'BiblioUniv API',
        'database' => 'error',
    ], 500);
}
