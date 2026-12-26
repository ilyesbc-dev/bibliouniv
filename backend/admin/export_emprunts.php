<?php
/**
 * BiblioUniv - Export CSV des emprunts (Bonus Admin)
 * Endpoint: /backend/admin/export_emprunts.php
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();
syncOverdueLoans($pdo);

$statut = trim((string) ($_GET['statut'] ?? 'all'));
$allowedStatuts = ['en_cours', 'en_retard', 'rendu'];
$where = '';
$params = [];

if (in_array($statut, $allowedStatuts, true)) {
    $where = 'WHERE e.statut = :statut';
    $params[':statut'] = $statut;
}

$sql = "SELECT e.id, u.matricule, CONCAT(u.prenom, ' ', u.nom) AS etudiant, u.email, u.groupe,
               l.titre AS livre, l.isbn, e.date_emprunt, e.date_retour_prevue,
               COALESCE(e.date_retour_effective, '') AS date_retour_effective, e.statut
        FROM emprunts e
        INNER JOIN utilisateurs u ON u.id = e.utilisateur_id
        INNER JOIN livres l ON l.id = e.livre_id
        {$where}
        ORDER BY e.date_emprunt DESC, e.id DESC";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$filename = 'bibliouniv_emprunts_' . date('Y-m-d') . '.csv';

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Pragma: no-cache');
header('Expires: 0');

$output = fopen('php://output', 'w');

// BOM UTF-8 pour une ouverture propre dans Microsoft Excel
fwrite($output, "\xEF\xBB\xBF");

// En-têtes CSV
fputcsv($output, [
    'ID',
    'Matricule',
    'Étudiant',
    'Email',
    'Groupe',
    'Titre du livre',
    'ISBN',
    'Date d\'emprunt',
    'Date de retour prévue',
    'Date de retour effective',
    'Statut',
], ';');

function csvSafe($value) {
    if (is_string($value) && preg_match('/^[\s\x00-\x1f]*[=+@-]/', $value)) return "'" . $value;
    return $value;
}
foreach ($rows as $row) {
    $row = array_map('csvSafe', $row);
    fputcsv($output, [
        $row['id'],
        $row['matricule'],
        $row['etudiant'],
        $row['email'],
        $row['groupe'],
        $row['livre'],
        $row['isbn'],
        $row['date_emprunt'],
        $row['date_retour_prevue'],
        $row['date_retour_effective'],
        $row['statut'],
    ], ';');
}

fclose($output);
exit;
