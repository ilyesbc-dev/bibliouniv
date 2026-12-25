<?php
/**
 * BiblioUniv - Gestion des étudiants (Admin)
 * Endpoint: /backend/admin/etudiants.php
 * GET  -> liste des étudiants avec statistiques d'emprunts (recherche q)
 * POST -> activer / désactiver un compte étudiant
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();
syncOverdueLoans($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $q = trim((string) ($_GET['q'] ?? ''));
    $params = [];
    $searchSql = '';
    if ($q !== '') {
        $searchSql = 'AND (u.nom LIKE :q1 OR u.prenom LIKE :q2 OR u.email LIKE :q3 OR u.matricule LIKE :q4 OR u.groupe LIKE :q5)';
        $like = '%' . $q . '%';
        $params = [':q1' => $like, ':q2' => $like, ':q3' => $like, ':q4' => $like, ':q5' => $like];
    }

    $sql = "SELECT u.id, u.nom, u.prenom, u.matricule, u.groupe, u.email, u.actif, u.date_inscription,
                   (SELECT COUNT(*) FROM emprunts e WHERE e.utilisateur_id = u.id AND e.statut IN ('en_cours', 'en_retard')) AS emprunts_actifs,
                   (SELECT COUNT(*) FROM emprunts e WHERE e.utilisateur_id = u.id AND e.statut = 'en_retard') AS emprunts_retard
            FROM utilisateurs u
            WHERE u.role = 'etudiant' {$searchSql}
            ORDER BY u.date_inscription DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $students = array_map(function ($row) {
        $row['id'] = (int) $row['id'];
        $row['actif'] = (int) $row['actif'];
        $row['emprunts_actifs'] = (int) $row['emprunts_actifs'];
        $row['emprunts_retard'] = (int) $row['emprunts_retard'];
        return $row;
    }, $stmt->fetchAll());

    jsonResponse(['success' => true, 'students' => $students]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = getRequestBody();
    $id = (int) ($data['id'] ?? 0);
    $actif = isset($data['actif']) ? ((int) $data['actif'] === 1 ? 1 : 0) : null;

    if ($id <= 0 || $actif === null) {
        jsonResponse(['success' => false, 'message' => 'Paramètres invalides.'], 400);
    }

    $stmt = $pdo->prepare("UPDATE utilisateurs SET actif = :actif WHERE id = :id AND role = 'etudiant'");
    $stmt->execute([':actif' => $actif, ':id' => $id]);

    if ($stmt->rowCount() === 0) {
        jsonResponse(['success' => false, 'message' => 'Étudiant introuvable ou statut inchangé.'], 404);
    }

    jsonResponse([
        'success' => true,
        'message' => $actif === 1 ? 'Compte étudiant activé.' : 'Compte étudiant désactivé.',
    ]);
}

jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
