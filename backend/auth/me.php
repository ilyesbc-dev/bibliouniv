<?php
/**
 * BiblioUniv - Authentification : Vérifier la session active (GET)
 * Endpoint: /backend/auth/me.php
 */

require_once __DIR__ . '/../includes/helpers.php';

if (empty($_SESSION['user']) || empty($_SESSION['user']['id'])) {
    jsonResponse([
        'success' => true,
        'authenticated' => false,
        'user' => null,
    ]);
}

$pdo = getPDO();
syncOverdueLoans($pdo);

$stmt = $pdo->prepare('SELECT id, nom, prenom, matricule, groupe, email, role, actif, date_inscription FROM utilisateurs WHERE id = :id LIMIT 1');
$stmt->execute([':id' => (int) $_SESSION['user']['id']]);
$user = $stmt->fetch();

if (!$user || (int) $user['actif'] !== 1) {
    $_SESSION = [];
    session_destroy();
    jsonResponse([
        'success' => true,
        'authenticated' => false,
        'user' => null,
    ]);
}

$userData = [
    'id'               => (int) $user['id'],
    'nom'              => $user['nom'],
    'prenom'           => $user['prenom'],
    'matricule'        => $user['matricule'],
    'groupe'           => $user['groupe'],
    'email'            => $user['email'],
    'role'             => $user['role'],
    'actif'            => (int) $user['actif'],
    'date_inscription' => $user['date_inscription'],
];

$_SESSION['user'] = $userData;

jsonResponse([
    'success' => true,
    'authenticated' => true,
    'user' => $userData,
]);
