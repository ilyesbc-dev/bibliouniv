<?php
/**
 * BiblioUniv - Tableau de bord étudiant (GET)
 * Endpoint: /backend/etudiant/dashboard.php
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

$user = requireRole('etudiant');
$uid = (int) $user['id'];
$pdo = getPDO();

// Synchronisation automatique des emprunts en retard
syncOverdueLoans($pdo);

$stats = getStudentQuotaStats($pdo, $uid);

// Compter l'historique des emprunts rendus
$stmtReturned = $pdo->prepare("SELECT COUNT(*) FROM emprunts WHERE utilisateur_id = :uid AND statut = 'rendu'");
$stmtReturned->execute([':uid' => $uid]);
$stats['returned_loans'] = (int) $stmtReturned->fetchColumn();
$stats['max_active'] = MAX_ACTIVE_ITEMS;

// Derniers emprunts actifs (en cours ou en retard)
$stmtActive = $pdo->prepare(
    "SELECT e.id, e.date_emprunt, e.date_retour_prevue, e.statut,
            l.id AS livre_id, l.titre, l.auteur, l.couverture, c.nom AS categorie_nom
     FROM emprunts e
     INNER JOIN livres l ON l.id = e.livre_id
     INNER JOIN categories c ON c.id = l.categorie_id
     WHERE e.utilisateur_id = :uid AND e.statut IN ('en_cours', 'en_retard')
     ORDER BY e.statut = 'en_retard' DESC, e.date_retour_prevue ASC
     LIMIT 5"
);
$stmtActive->execute([':uid' => $uid]);
$activeLoans = array_map(function ($row) {
    $row['couverture_url'] = getCoverUrl($row['couverture']);
    return $row;
}, $stmtActive->fetchAll());

// Réservations récentes
$stmtRes = $pdo->prepare(
    "SELECT r.id, r.date_reservation, r.statut,
            l.id AS livre_id, l.titre, l.auteur, l.nb_disponibles, l.couverture
     FROM reservations r
     INNER JOIN livres l ON l.id = r.livre_id
     WHERE r.utilisateur_id = :uid
     ORDER BY r.date_reservation DESC
     LIMIT 6"
);
$stmtRes->execute([':uid' => $uid]);
$reservations = array_map(function ($row) {
    $row['couverture_url'] = getCoverUrl($row['couverture']);
    return $row;
}, $stmtRes->fetchAll());

jsonResponse([
    'success'      => true,
    'stats'        => $stats,
    'active_loans' => $activeLoans,
    'reservations' => $reservations,
]);
