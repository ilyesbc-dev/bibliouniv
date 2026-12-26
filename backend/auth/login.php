<?php
/**
 * BiblioUniv - Authentification : Connexion (POST)
 * Endpoint: /backend/auth/login.php
 */

require_once __DIR__ . '/../includes/helpers.php';
require_once __DIR__ . '/../includes/login_rate_limit.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$email = trim((string) ($data['email'] ?? ''));
$password = (string) ($data['password'] ?? $data['mot_de_passe'] ?? '');

if ($email === '' || $password === '') {
    jsonResponse(['success' => false, 'message' => 'Veuillez renseigner votre email et votre mot de passe.'], 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['success' => false, 'message' => 'Adresse email invalide.'], 400);
}

if (!throttleLogin($email)) {
    header('Retry-After: 300');
    jsonResponse(['success' => false, 'message' => 'Trop de tentatives. Réessayez dans quelques minutes.'], 429);
}

$pdo = getPDO();
$stmt = $pdo->prepare('SELECT id, nom, prenom, matricule, groupe, email, mot_de_passe, role, actif, date_inscription FROM utilisateurs WHERE email = :email LIMIT 1');
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['mot_de_passe'])) {
    jsonResponse(['success' => false, 'message' => 'Email ou mot de passe incorrect.'], 401);
}

if ((int) $user['actif'] !== 1) {
    jsonResponse(['success' => false, 'message' => 'Votre compte a été désactivé par l\'administrateur.'], 403);
}

throttleLogin($email, true);

// Synchroniser automatiquement les emprunts en retard dès la connexion
syncOverdueLoans($pdo);

// Régénérer l'ID de session pour prévenir la fixation de session
session_regenerate_id(true);
$_SESSION = [];
$_SESSION['login_at'] = $_SESSION['last_activity'] = time();
$_SESSION['credential_version'] = hash('sha256', $user['mot_de_passe']);

$_SESSION['user'] = [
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

jsonResponse([
    'success' => true,
    'message' => 'Connexion réussie. Bienvenue ' . $user['prenom'] . ' !',
    'user'    => $_SESSION['user'],
]);
