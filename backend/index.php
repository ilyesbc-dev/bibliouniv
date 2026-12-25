<?php
/**
 * BiblioUniv - Point d'entrée API racine
 */

require_once __DIR__ . '/includes/helpers.php';

jsonResponse([
    'success' => true,
    'service' => 'BiblioUniv API',
    'status' => 'ok',
    'health' => '/health.php',
]);
