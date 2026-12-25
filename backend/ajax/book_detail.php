<?php
/**
 * BiblioUniv - Détail d'un livre (GET)
 * Endpoint: /backend/ajax/book_detail.php?id=1
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

$id = (int) ($_GET['id'] ?? 0);
if ($id <= 0) {
    jsonResponse(['success' => false, 'message' => 'Identifiant de livre invalide.'], 400);
}

$pdo = getPDO();
$stmt = $pdo->prepare(
    'SELECT l.id, l.titre, l.auteur, l.editeur, l.annee, l.isbn, l.resume,
            l.couverture, l.nb_exemplaires, l.nb_disponibles, l.categorie_id,
            l.date_ajout, c.nom AS categorie_nom
     FROM livres l
     INNER JOIN categories c ON c.id = l.categorie_id
     WHERE l.id = :id
     LIMIT 1'
);
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();

if (!$row) {
    jsonResponse(['success' => false, 'message' => 'Livre introuvable.'], 404);
}

$book = [
    'id'             => (int) $row['id'],
    'titre'          => $row['titre'],
    'auteur'         => $row['auteur'],
    'editeur'        => $row['editeur'],
    'annee'          => $row['annee'] !== null ? (int) $row['annee'] : null,
    'isbn'           => $row['isbn'],
    'resume'         => $row['resume'],
    'couverture'     => $row['couverture'],
    'couverture_url' => getCoverUrl($row['couverture']),
    'nb_exemplaires' => (int) $row['nb_exemplaires'],
    'nb_disponibles' => (int) $row['nb_disponibles'],
    'disponible'     => (int) $row['nb_disponibles'] > 0,
    'categorie_id'   => (int) $row['categorie_id'],
    'categorie_nom'  => $row['categorie_nom'],
    'date_ajout'     => $row['date_ajout'],
];

$userStatus = [
    'already_reserved' => false,
    'already_borrowed' => false,
    'has_overdue'      => false,
    'total_active'     => 0,
];

$user = getOptionalUser();
if ($user && $user['role'] === 'etudiant') {
    syncOverdueLoans($pdo);
    $uid = (int) $user['id'];

    $stmtRes = $pdo->prepare(
        "SELECT COUNT(*) FROM reservations WHERE utilisateur_id = :uid AND livre_id = :lid AND statut = 'en_attente'"
    );
    $stmtRes->execute([':uid' => $uid, ':lid' => $id]);
    $userStatus['already_reserved'] = ((int) $stmtRes->fetchColumn()) > 0;

    $stmtLoan = $pdo->prepare(
        "SELECT COUNT(*) FROM emprunts WHERE utilisateur_id = :uid AND livre_id = :lid AND statut IN ('en_cours', 'en_retard')"
    );
    $stmtLoan->execute([':uid' => $uid, ':lid' => $id]);
    $userStatus['already_borrowed'] = ((int) $stmtLoan->fetchColumn()) > 0;

    $quota = getStudentQuotaStats($pdo, $uid);
    $userStatus['has_overdue'] = $quota['overdue_loans'] > 0;
    $userStatus['total_active'] = $quota['total_active'];
}

jsonResponse([
    'success'     => true,
    'book'        => $book,
    'user_status' => $userStatus,
]);
