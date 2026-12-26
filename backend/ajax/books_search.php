<?php
/**
 * BiblioUniv - Recherche dynamique AJAX du catalogue (GET)
 * Endpoint: /backend/ajax/books_search.php
 * Paramètres : q, categorie_id, disponibilite ('all'|'disponible'|'indisponible'), page, limit
 */

define('BIBLIO_PUBLIC_READ', true);
require_once __DIR__ . '/../includes/helpers.php';

$pdo = getPDO();

$q             = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 200);
$orderBy = match ($_GET['sort'] ?? 'recent') {
    'title' => 'l.titre ASC, l.id ASC',
    'year_desc' => 'l.annee DESC, l.id DESC',
    'available' => 'l.nb_disponibles DESC, l.id DESC',
    default => 'l.date_ajout DESC, l.id DESC',
};
$categorieId   = isset($_GET['categorie_id']) && $_GET['categorie_id'] !== '' ? (int) $_GET['categorie_id'] : 0;
$disponibilite = trim((string) ($_GET['disponibilite'] ?? 'all'));
$page          = min(100000, max(1, (int) ($_GET['page'] ?? 1)));
$limit         = (int) ($_GET['limit'] ?? 9);
if ($limit < 1 || $limit > 50) {
    $limit = 9;
}
$offset = ($page - 1) * $limit;

$where = [];
$params = [];

if ($q !== '') {
    $where[] = '(l.titre LIKE :q1 OR l.auteur LIKE :q2 OR l.isbn LIKE :q3)';
    $like = '%' . $q . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
}

if ($categorieId > 0) {
    $where[] = 'l.categorie_id = :categorie_id';
    $params[':categorie_id'] = $categorieId;
}

if ($disponibilite === 'disponible') {
    $where[] = 'l.nb_disponibles > 0';
} elseif ($disponibilite === 'indisponible') {
    $where[] = 'l.nb_disponibles = 0';
}

$whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Compter le total pour la pagination
$countSql = "SELECT COUNT(*) FROM livres l {$whereSql}";
$stmtCount = $pdo->prepare($countSql);
$stmtCount->execute($params);
$total = (int) $stmtCount->fetchColumn();
$totalPages = max(1, (int) ceil($total / $limit));

// Récupérer les livres paginés
$sql = "SELECT l.id, l.titre, l.auteur, l.editeur, l.annee, l.isbn, l.resume,
               l.couverture, l.nb_exemplaires, l.nb_disponibles, l.categorie_id,
               l.date_ajout, c.nom AS categorie_nom
        FROM livres l
        INNER JOIN categories c ON c.id = l.categorie_id
        {$whereSql}
        ORDER BY {$orderBy}
        LIMIT :limit OFFSET :offset";

$stmt = $pdo->prepare($sql);
foreach ($params as $key => $val) {
    $stmt->bindValue($key, $val);
}
$stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
$stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
$stmt->execute();
$rows = $stmt->fetchAll();

$books = array_map(function (array $row): array {
    return [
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
}, $rows);

// Retourner aussi la liste des catégories pour alimenter les filtres
$categories = $pdo->query('SELECT id, nom, description FROM categories ORDER BY nom ASC')->fetchAll();

jsonResponse([
    'success'    => true,
    'books'      => $books,
    'categories' => $categories,
    'pagination' => [
        'page'        => $page,
        'limit'       => $limit,
        'total'       => $total,
        'total_pages' => $totalPages,
    ],
]);
