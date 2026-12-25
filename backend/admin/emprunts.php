<?php
/**
 * BiblioUniv - Gestion des emprunts (Admin)
 * Endpoint: /backend/admin/emprunts.php
 * GET  -> liste des emprunts (?statut=all|en_cours|en_retard|rendu)
 * POST -> action=return (enregistre le retour, incrémente nb_disponibles)
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();

// Synchronisation automatique des retards
syncOverdueLoans($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $statut = trim((string) ($_GET['statut'] ?? 'all'));
    $allowedStatuts = ['en_cours', 'en_retard', 'rendu'];
    $where = '';
    $params = [];

    if (in_array($statut, $allowedStatuts, true)) {
        $where = 'WHERE e.statut = :statut';
        $params[':statut'] = $statut;
    }

    $sql = "SELECT e.id, e.date_emprunt, e.date_retour_prevue, e.date_retour_effective, e.statut,
                   GREATEST(0, DATEDIFF(CURDATE(), e.date_retour_prevue)) AS jours_retard,
                   u.id AS utilisateur_id, u.nom, u.prenom, u.matricule, u.groupe, u.email,
                   l.id AS livre_id, l.titre AS livre_titre, l.auteur AS livre_auteur
            FROM emprunts e
            INNER JOIN utilisateurs u ON u.id = e.utilisateur_id
            INNER JOIN livres l ON l.id = e.livre_id
            {$where}
            ORDER BY FIELD(e.statut, 'en_retard', 'en_cours', 'rendu'), e.date_retour_prevue ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    jsonResponse([
        'success' => true,
        'loans'   => $stmt->fetchAll(),
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$id = (int) ($data['id'] ?? 0);
$action = trim((string) ($data['action'] ?? 'return'));

if ($id <= 0 || $action !== 'return') {
    jsonResponse(['success' => false, 'message' => 'Paramètres invalides.'], 400);
}

$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare(
        'SELECT e.id, e.livre_id, e.statut, l.nb_exemplaires, l.nb_disponibles, l.titre
         FROM emprunts e
         INNER JOIN livres l ON l.id = e.livre_id
         WHERE e.id = :id
         FOR UPDATE'
    );
    $stmt->execute([':id' => $id]);
    $loan = $stmt->fetch();

    if (!$loan) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Emprunt introuvable.'], 404);
    }

    if ($loan['statut'] === 'rendu') {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Cet emprunt est déjà marqué comme rendu.'], 409);
    }

    // 1. Marquer l'emprunt comme rendu avec la date effective du jour
    $stmtUpdLoan = $pdo->prepare(
        "UPDATE emprunts SET statut = 'rendu', date_retour_effective = CURDATE() WHERE id = :id"
    );
    $stmtUpdLoan->execute([':id' => $id]);

    // 2. Incrémenter nb_disponibles sans dépasser nb_exemplaires
    $stmtUpdBook = $pdo->prepare(
        'UPDATE livres SET nb_disponibles = LEAST(nb_exemplaires, nb_disponibles + 1) WHERE id = :lid'
    );
    $stmtUpdBook->execute([':lid' => (int) $loan['livre_id']]);

    $pdo->commit();

    jsonResponse([
        'success' => true,
        'message' => 'Retour enregistré pour « ' . $loan['titre'] . ' ».',
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    jsonResponse(['success' => false, 'message' => 'Erreur lors de l\'enregistrement du retour.'], 500);
}
