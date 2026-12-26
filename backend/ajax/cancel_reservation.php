<?php
/**
 * BiblioUniv - Annulation d'une réservation étudiant (AJAX POST)
 * Endpoint: /backend/ajax/cancel_reservation.php
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$user = requireRole('etudiant');
$uid = (int) $user['id'];

$data = getRequestBody();
$reservationId = (int) ($data['reservation_id'] ?? 0);

if ($reservationId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Identifiant de réservation invalide.'], 400);
}

$pdo = getPDO();
$stmt = $pdo->prepare(
    'SELECT id, utilisateur_id, statut FROM reservations WHERE id = :id LIMIT 1'
);
$stmt->execute([':id' => $reservationId]);
$reservation = $stmt->fetch();

if (!$reservation || (int) $reservation['utilisateur_id'] !== $uid) {
    jsonResponse(['success' => false, 'message' => 'Réservation introuvable.'], 404);
}

if ($reservation['statut'] !== 'en_attente') {
    jsonResponse([
        'success' => false,
        'message' => 'Seules les réservations en attente peuvent être annulées.',
    ], 409);
}

$stmtUpdate = $pdo->prepare("UPDATE reservations SET statut = 'annulee' WHERE id = :id AND utilisateur_id = :uid AND statut = 'en_attente'");
$stmtUpdate->execute([':id' => $reservationId, ':uid' => $uid]);
if ($stmtUpdate->rowCount() !== 1) jsonResponse(['success' => false, 'message' => 'Réservation déjà traitée.'], 409);

jsonResponse([
    'success' => true,
    'message' => 'Votre réservation a été annulée avec succès.',
]);
