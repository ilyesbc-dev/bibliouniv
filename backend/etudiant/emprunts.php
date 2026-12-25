<?php
/**
 * BiblioUniv - Emprunts & Réservations de l'étudiant (GET)
 * Endpoint: /backend/etudiant/emprunts.php?type=all|active|history|reservations
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

$user = requireRole('etudiant');
$uid = (int) $user['id'];
$pdo = getPDO();

syncOverdueLoans($pdo);

$type = trim((string) ($_GET['type'] ?? 'all'));

$response = [
    'success' => true,
];

if ($type === 'all' || $type === 'active') {
    $stmt = $pdo->prepare(
        "SELECT e.id, e.livre_id, e.date_emprunt, e.date_retour_prevue, e.date_retour_effective, e.statut,
                l.titre, l.auteur, l.isbn, l.couverture, c.nom AS categorie_nom
         FROM emprunts e
         INNER JOIN livres l ON l.id = e.livre_id
         INNER JOIN categories c ON c.id = l.categorie_id
         WHERE e.utilisateur_id = :uid AND e.statut IN ('en_cours', 'en_retard')
         ORDER BY e.statut = 'en_retard' DESC, e.date_retour_prevue ASC"
    );
    $stmt->execute([':uid' => $uid]);
    $response['active_loans'] = array_map(function ($row) {
        $row['couverture_url'] = getCoverUrl($row['couverture']);
        return $row;
    }, $stmt->fetchAll());
}

if ($type === 'all' || $type === 'history') {
    $stmt = $pdo->prepare(
        "SELECT e.id, e.livre_id, e.date_emprunt, e.date_retour_prevue, e.date_retour_effective, e.statut,
                l.titre, l.auteur, l.isbn, l.couverture, c.nom AS categorie_nom
         FROM emprunts e
         INNER JOIN livres l ON l.id = e.livre_id
         INNER JOIN categories c ON c.id = l.categorie_id
         WHERE e.utilisateur_id = :uid AND e.statut = 'rendu'
         ORDER BY e.date_retour_effective DESC, e.id DESC"
    );
    $stmt->execute([':uid' => $uid]);
    $response['history'] = array_map(function ($row) {
        $row['couverture_url'] = getCoverUrl($row['couverture']);
        return $row;
    }, $stmt->fetchAll());
}

if ($type === 'all' || $type === 'reservations') {
    $stmt = $pdo->prepare(
        "SELECT r.id, r.livre_id, r.date_reservation, r.statut,
                l.titre, l.auteur, l.nb_disponibles, l.couverture, c.nom AS categorie_nom
         FROM reservations r
         INNER JOIN livres l ON l.id = r.livre_id
         INNER JOIN categories c ON c.id = l.categorie_id
         WHERE r.utilisateur_id = :uid
         ORDER BY r.date_reservation DESC"
    );
    $stmt->execute([':uid' => $uid]);
    $response['reservations'] = array_map(function ($row) {
        $row['couverture_url'] = getCoverUrl($row['couverture']);
        return $row;
    }, $stmt->fetchAll());
}

jsonResponse($response);
