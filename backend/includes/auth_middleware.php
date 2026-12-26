<?php
require_once __DIR__ . '/helpers.php';

/** Revalidate account role, activation and password version on every authenticated request. */
function getOptionalUser(): ?array
{
    if (empty($_SESSION['user']['id'])) return null;
    $pdo = getPDO();
    $stmt = $pdo->prepare('SELECT id, nom, prenom, matricule, groupe, email, role, actif, date_inscription, mot_de_passe FROM utilisateurs WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => (int) $_SESSION['user']['id']]);
    $user = $stmt->fetch();
    if (!$user || (int) $user['actif'] !== 1 ||
        !hash_equals(hash('sha256', $user['mot_de_passe']), (string) ($_SESSION['credential_version'] ?? ''))) {
        $_SESSION = [];
        session_regenerate_id(true);
        return null;
    }
    unset($user['mot_de_passe']);
    $user['id'] = (int) $user['id'];
    $user['actif'] = (int) $user['actif'];
    return $_SESSION['user'] = $user;
}

function requireAuth(): array
{
    $user = getOptionalUser();
    if (!$user) jsonResponse(['success' => false, 'message' => 'Authentification requise. Veuillez vous connecter.'], 401);
    return $user;
}

function requireRole(string $role): array
{
    $user = requireAuth();
    if ($user['role'] !== $role) jsonResponse(['success' => false, 'message' => 'Accès refusé.'], 403);
    return $user;
}
