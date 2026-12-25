<?php
/**
 * BiblioUniv - Middleware d'authentification et de contrôle d'accès par rôle (RBAC)
 */

require_once __DIR__ . '/helpers.php';

/**
 * Vérifie qu'un utilisateur est connecté et retourne ses informations de session.
 */
function requireAuth(): array
{
    if (empty($_SESSION['user']) || empty($_SESSION['user']['id'])) {
        jsonResponse([
            'success' => false,
            'message' => 'Authentification requise. Veuillez vous connecter.',
        ], 401);
    }

    // Recharger l'état actif en base pour bloquer immédiatement un compte désactivé
    $pdo = getPDO();
    $stmt = $pdo->prepare('SELECT id, nom, prenom, matricule, groupe, email, role, actif FROM utilisateurs WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => (int) $_SESSION['user']['id']]);
    $user = $stmt->fetch();

    if (!$user || (int) $user['actif'] !== 1) {
        $_SESSION = [];
        session_destroy();
        jsonResponse([
            'success' => false,
            'message' => 'Votre compte est désactivé ou introuvable.',
        ], 403);
    }

    $_SESSION['user'] = [
        'id'        => (int) $user['id'],
        'nom'       => $user['nom'],
        'prenom'    => $user['prenom'],
        'matricule' => $user['matricule'],
        'groupe'    => $user['groupe'],
        'email'     => $user['email'],
        'role'      => $user['role'],
        'actif'     => (int) $user['actif'],
    ];

    return $_SESSION['user'];
}

/**
 * Vérifie que l'utilisateur connecté possède l'un des rôles autorisés.
 */
function requireRole(string $role): array
{
    $user = requireAuth();

    if ($user['role'] !== $role) {
        jsonResponse([
            'success' => false,
            'message' => 'Accès refusé. Vous n\'avez pas les permissions nécessaires.',
        ], 403);
    }

    return $user;
}

/**
 * Retourne l'utilisateur connecté s'il existe, sans bloquer les visiteurs anonymes.
 */
function getOptionalUser(): ?array
{
    if (empty($_SESSION['user']) || empty($_SESSION['user']['id'])) {
        return null;
    }
    return $_SESSION['user'];
}
