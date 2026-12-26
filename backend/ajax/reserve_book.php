<?php
/**
 * BiblioUniv - Réservation d'un livre (AJAX POST)
 * Endpoint: /backend/ajax/reserve_book.php
 * Règles métier :
 *  - Étudiant connecté uniquement
 *  - Bloqué si l'étudiant a un emprunt en retard non rendu
 *  - Maximum 3 emprunts/réservations actifs combinés
 *  - Impossible de réserver deux fois le même livre actif/en attente
 *  - Le livre doit avoir au moins 1 exemplaire disponible
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$user = requireRole('etudiant');
$uid = (int) $user['id'];

$data = getRequestBody();
$livreId = (int) ($data['livre_id'] ?? 0);

if ($livreId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Livre invalide.'], 400);
}

$pdo = getPDO();
// Synchroniser automatiquement les emprunts en retard avant les contrôles
syncOverdueLoans($pdo);
$pdo->beginTransaction();
try {
    $lock = $pdo->prepare('SELECT id FROM utilisateurs WHERE id = :id AND actif = 1 FOR UPDATE');
    $lock->execute([':id' => $uid]);
    if (!$lock->fetch()) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Compte indisponible.'], 403);
    }

// 1. Vérifier que le livre existe et est disponible
$stmtBook = $pdo->prepare('SELECT id, titre, nb_disponibles FROM livres WHERE id = :id LIMIT 1');
$stmtBook->execute([':id' => $livreId]);
$book = $stmtBook->fetch();

if (!$book) {
    $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => 'Livre introuvable.'], 404);
}

if ((int) $book['nb_disponibles'] <= 0) {
    $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => 'Aucun exemplaire n\'est disponible actuellement pour ce livre.'], 409);
}

// 2. Vérifier l'absence d'emprunt en retard non résolu
$quota = getStudentQuotaStats($pdo, $uid);
if ($quota['overdue_loans'] > 0) {
    $pdo->rollBack();
    jsonResponse([
        'success' => false,
        'message' => 'Réservation bloquée : vous avez ' . $quota['overdue_loans'] . ' emprunt(s) en retard. Veuillez le(s) restituer à la bibliothèque.',
    ], 403);
}

// 3. Vérifier si le livre est déjà réservé ou emprunté par cet étudiant
$stmtDupRes = $pdo->prepare(
    "SELECT id FROM reservations WHERE utilisateur_id = :uid AND livre_id = :lid AND statut = 'en_attente' LIMIT 1"
);
$stmtDupRes->execute([':uid' => $uid, ':lid' => $livreId]);
if ($stmtDupRes->fetch()) {
    $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => 'Vous avez déjà une réservation en attente pour ce livre.'], 409);
}

$stmtDupLoan = $pdo->prepare(
    "SELECT id FROM emprunts WHERE utilisateur_id = :uid AND livre_id = :lid AND statut IN ('en_cours', 'en_retard') LIMIT 1"
);
$stmtDupLoan->execute([':uid' => $uid, ':lid' => $livreId]);
if ($stmtDupLoan->fetch()) {
    $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => 'Vous avez déjà un emprunt en cours pour ce livre.'], 409);
}

// 4. Vérifier la limite maximale de 3 emprunts + réservations actifs
if ($quota['total_active'] >= MAX_ACTIVE_ITEMS) {
    $pdo->rollBack();
    jsonResponse([
        'success' => false,
        'message' => 'Limite atteinte : vous ne pouvez pas dépasser ' . MAX_ACTIVE_ITEMS . ' emprunts/réservations actifs simultanément.',
    ], 403);
}

// 5. Créer la réservation en attente
$stmtInsert = $pdo->prepare(
    "INSERT INTO reservations (utilisateur_id, livre_id, statut) VALUES (:uid, :lid, 'en_attente')"
);
$stmtInsert->execute([
    ':uid' => $uid,
    ':lid' => $livreId,
]);

$reservationId = (int) $pdo->lastInsertId();
$pdo->commit();
jsonResponse([
    'success'        => true,
    'message'        => 'Réservation confirmée pour « ' . $book['titre'] . ' ». En attente de validation par un bibliothécaire.',
    'reservation_id' => $reservationId,
], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => 'Réservation impossible pour le moment.'], 503);
}
