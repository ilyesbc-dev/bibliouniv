<?php
/**
 * BiblioUniv - Profil étudiant : lecture & mise à jour / changement mot de passe
 * Endpoint: /backend/etudiant/profil.php
 * GET  -> infos du profil
 * POST -> action='update_info' | action='change_password'
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

$user = requireRole('etudiant');
$uid = (int) $user['id'];
$pdo = getPDO();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT id, nom, prenom, matricule, groupe, email, role, date_inscription
         FROM utilisateurs WHERE id = :id LIMIT 1'
    );
    $stmt->execute([':id' => $uid]);
    jsonResponse(['success' => true, 'profile' => $stmt->fetch()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$action = $data['action'] ?? 'update_info';

if ($action === 'change_password') {
    $oldPassword     = (string) ($data['old_password'] ?? '');
    $newPassword     = (string) ($data['new_password'] ?? '');
    $confirmPassword = (string) ($data['confirm_password'] ?? '');

    if ($oldPassword === '' || $newPassword === '' || $confirmPassword === '') {
        jsonResponse(['success' => false, 'message' => 'Tous les champs de mot de passe sont obligatoires.'], 400);
    }
    if (strlen($newPassword) < 12 || strlen($newPassword) > 72) {
        jsonResponse(['success' => false, 'message' => 'Le nouveau mot de passe doit contenir entre 12 et 72 octets.'], 422);
    }
    if ($newPassword !== $confirmPassword) {
        jsonResponse(['success' => false, 'message' => 'La confirmation du mot de passe ne correspond pas.'], 422);
    }

    $stmt = $pdo->prepare('SELECT mot_de_passe FROM utilisateurs WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $uid]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($oldPassword, $row['mot_de_passe'])) {
        jsonResponse(['success' => false, 'message' => 'L\'ancien mot de passe est incorrect.'], 403);
    }

    $newHash = password_hash($newPassword, PASSWORD_BCRYPT);
    $stmtUpd = $pdo->prepare('UPDATE utilisateurs SET mot_de_passe = :hash WHERE id = :id');
    $stmtUpd->execute([':hash' => $newHash, ':id' => $uid]);
    session_regenerate_id(true);
    $_SESSION['credential_version'] = hash('sha256', $newHash);

    jsonResponse(['success' => true, 'message' => 'Votre mot de passe a été modifié avec succès.']);
}

// Mise à jour des informations personnelles
$nom    = sanitizeString($data['nom'] ?? '');
$prenom = sanitizeString($data['prenom'] ?? '');
$groupe = sanitizeString($data['groupe'] ?? '');
$email  = trim((string) ($data['email'] ?? ''));

$errors = [];
if (mb_strlen($nom) < 2) {
    $errors['nom'] = 'Le nom doit contenir au moins 2 caractères.';
}
if (mb_strlen($prenom) < 2) {
    $errors['prenom'] = 'Le prénom doit contenir au moins 2 caractères.';
}
if (mb_strlen($groupe) < 2) {
    $errors['groupe'] = 'Veuillez indiquer votre groupe.';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Adresse email invalide.';
}

if (!empty($errors)) {
    jsonResponse(['success' => false, 'message' => 'Veuillez corriger les champs invalides.', 'errors' => $errors], 422);
}

// Vérifier unicité email si modifié
$stmtCheck = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = :email AND id <> :id LIMIT 1');
$stmtCheck->execute([':email' => $email, ':id' => $uid]);
if ($stmtCheck->fetch()) {
    jsonResponse(['success' => false, 'message' => 'Cette adresse email est déjà utilisée par un autre compte.'], 409);
}

$stmtUpdate = $pdo->prepare(
    'UPDATE utilisateurs SET nom = :nom, prenom = :prenom, groupe = :groupe, email = :email WHERE id = :id'
);
$stmtUpdate->execute([
    ':nom'    => $nom,
    ':prenom' => $prenom,
    ':groupe' => $groupe,
    ':email'  => $email,
    ':id'     => $uid,
]);

$_SESSION['user']['nom']    = $nom;
$_SESSION['user']['prenom'] = $prenom;
$_SESSION['user']['groupe'] = $groupe;
$_SESSION['user']['email']  = $email;

jsonResponse([
    'success' => true,
    'message' => 'Profil mis à jour avec succès.',
    'user'    => $_SESSION['user'],
]);
