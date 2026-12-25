<?php
/**
 * BiblioUniv - Gestion des réservations (Admin)
 * Endpoint: /backend/admin/reservations.php
 * GET  -> liste des réservations (?statut=all|en_attente|validee|refusee|annulee)
 * POST -> action=validate (passe en 'validee', crée un emprunt de 14 jours, décrémente nb_disponibles)
 *      -> action=refuse (passe en 'refusee')
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();
syncOverdueLoans($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $statut = trim((string) ($_GET['statut'] ?? 'all'));
    $allowedStatuts = ['en_attente', 'validee', 'refusee', 'annulee'];
    $where = '';
    $params = [];

    if (in_array($statut, $allowedStatuts, true)) {
        $where = 'WHERE r.statut = :statut';
        $params[':statut'] = $statut;
    }

    $sql = "SELECT r.id, r.date_reservation, r.statut,
                   u.id AS utilisateur_id, u.nom, u.prenom, u.matricule, u.groupe, u.email,
                   l.id AS livre_id, l.titre AS livre_titre, l.auteur AS livre_auteur, l.nb_disponibles
            FROM reservations r
            INNER JOIN utilisateurs u ON u.id = r.utilisateur_id
            INNER JOIN livres l ON l.id = r.livre_id
            {$where}
            ORDER BY r.statut = 'en_attente' DESC, r.date_reservation DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    jsonResponse([
        'success'      => true,
        'reservations' => $stmt->fetchAll(),
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$id = (int) ($data['id'] ?? 0);
$action = trim((string) ($data['action'] ?? ''));

if ($id <= 0 || !in_array($action, ['validate', 'refuse'], true)) {
    jsonResponse(['success' => false, 'message' => 'Paramètres invalides.'], 400);
}

$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare(
        'SELECT r.*, l.nb_disponibles, l.titre AS livre_titre
         FROM reservations r
         INNER JOIN livres l ON l.id = r.livre_id
         WHERE r.id = :id
         FOR UPDATE'
    );
    $stmt->execute([':id' => $id]);
    $res = $stmt->fetch();

    if (!$res) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Réservation introuvable.'], 404);
    }

    if ($res['statut'] !== 'en_attente') {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Cette réservation a déjà été traitée.'], 409);
    }

    if ($action === 'refuse') {
        $stmtUpd = $pdo->prepare("UPDATE reservations SET statut = 'refusee' WHERE id = :id");
        $stmtUpd->execute([':id' => $id]);
        $pdo->commit();
        jsonResponse(['success' => true, 'message' => 'Réservation refusée.']);
    }

    // Action = validate
    if ((int) $res['nb_disponibles'] <= 0) {
        $pdo->rollBack();
        jsonResponse([
            'success' => false,
            'message' => 'Impossible de valider : aucun exemplaire disponible pour « ' . $res['livre_titre'] . ' ».',
        ], 409);
    }

    // 1. Mettre à jour la réservation
    $stmtRes = $pdo->prepare("UPDATE reservations SET statut = 'validee' WHERE id = :id");
    $stmtRes->execute([':id' => $id]);

    // 2. Créer un emprunt de 14 jours
    $stmtLoan = $pdo->prepare(
        "INSERT INTO emprunts (utilisateur_id, livre_id, date_emprunt, date_retour_prevue, statut)
         VALUES (:uid, :lid, CURDATE(), DATE_ADD(CURDATE(), INTERVAL :days DAY), 'en_cours')"
    );
    $stmtLoan->execute([
        ':uid'  => (int) $res['utilisateur_id'],
        ':lid'  => (int) $res['livre_id'],
        ':days' => LOAN_DURATION_DAYS,
    ]);

    // 3. Décrémenter le nombre d'exemplaires disponibles
    $stmtBook = $pdo->prepare('UPDATE livres SET nb_disponibles = nb_disponibles - 1 WHERE id = :lid');
    $stmtBook->execute([':lid' => (int) $res['livre_id']]);

    $pdo->commit();

    jsonResponse([
        'success' => true,
        'message' => 'Réservation validée ! Un emprunt de ' . LOAN_DURATION_DAYS . ' jours a été créé.',
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    jsonResponse(['success' => false, 'message' => 'Erreur lors du traitement de la réservation.'], 500);
}
