<?php
require_once __DIR__ . '/../includes/auth_middleware.php';
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}
$user = getOptionalUser();
jsonResponse(['success' => true, 'authenticated' => $user !== null, 'user' => $user]);
