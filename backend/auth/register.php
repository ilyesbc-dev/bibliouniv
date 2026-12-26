<?php
/**
 * BiblioUniv - Authentification : Inscription étudiant (POST)
 * Endpoint: /backend/auth/register.php
 */

require_once __DIR__ . '/../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();

$nom             = sanitizeString($data['nom'] ?? '');
$prenom          = sanitizeString($data['prenom'] ?? '');
$matricule       = sanitizeString($data['matricule'] ?? '');
$groupe          = sanitizeString($data['groupe'] ?? '');
$email           = trim((string) ($data['email'] ?? ''));
$password        = (string) ($data['password'] ?? $data['mot_de_passe'] ?? '');
$confirmPassword = (string) ($data['confirm_password'] ?? $data['confirmPassword'] ?? '');

$errors = [];

if (mb_strlen($nom) < 2) {
    $errors['nom'] = 'Le nom doit contenir au moins 2 caractères.';
}
if (mb_strlen($prenom) < 2) {
    $errors['prenom'] = 'Le prénom doit contenir au moins 2 caractères.';
}
if (mb_strlen($matricule) < 4) {
    $errors['matricule'] = 'Le matricule doit contenir au moins 4 caractères.';
}
if (mb_strlen($groupe) < 2) {
    $errors['groupe'] = 'Veuillez indiquer votre groupe (ex: ISIL-1).';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Adresse email invalide.';
}
if (strlen($password) < 12 || strlen($password) > 72) {
    $errors['password'] = 'Le mot de passe doit contenir entre 12 et 72 octets.';
}
if ($password !== $confirmPassword) {
    $errors['confirm_password'] = 'Les mots de passe ne correspondent pas.';
}

if (!empty($errors)) {
    jsonResponse([
        'success' => false,
        'message' => 'Veuillez corriger les erreurs du formulaire.',
        'errors'  => $errors,
    ], 422);
}

$pdo = getPDO();

// Vérifier l'unicité de l'email
$stmtEmail = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = :email LIMIT 1');
$stmtEmail->execute([':email' => $email]);
if ($stmtEmail->fetch()) {
    $errors['email'] = 'Cette adresse email est déjà utilisée.';
}

// Vérifier l'unicité du matricule
$stmtMat = $pdo->prepare('SELECT id FROM utilisateurs WHERE matricule = :matricule LIMIT 1');
$stmtMat->execute([':matricule' => $matricule]);
if ($stmtMat->fetch()) {
    $errors['matricule'] = 'Ce matricule est déjà enregistré.';
}

if (!empty($errors)) {
    jsonResponse([
        'success' => false,
        'message' => 'Un compte existe déjà avec ces identifiants.',
        'errors'  => $errors,
    ], 409);
}

// Hashage sécurisé du mot de passe avec bcrypt
$hashedPassword = password_hash($password, PASSWORD_BCRYPT);

$stmtInsert = $pdo->prepare(
    'INSERT INTO utilisateurs (nom, prenom, matricule, groupe, email, mot_de_passe, role, actif)
     VALUES (:nom, :prenom, :matricule, :groupe, :email, :mot_de_passe, \'etudiant\', 1)'
);
$stmtInsert->execute([
    ':nom'          => $nom,
    ':prenom'       => $prenom,
    ':matricule'    => $matricule,
    ':groupe'       => $groupe,
    ':email'        => $email,
    ':mot_de_passe' => $hashedPassword,
]);

jsonResponse([
    'success' => true,
    'message' => 'Inscription réussie ! Vous pouvez maintenant vous connecter.',
], 201);
