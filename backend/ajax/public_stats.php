<?php
/**
 * BiblioUniv - Statistiques publiques agrégées (GET)
 * Endpoint: /backend/ajax/public_stats.php
 * Retourne uniquement des compteurs réels issus de la base de données (aucune donnée personnelle).
 */

define('BIBLIO_PUBLIC_READ', true);
require_once __DIR__ . '/../includes/helpers.php';

$pdo = getPDO();

$bookStats = $pdo->query(
    'SELECT COUNT(*) AS total_books,
            COALESCE(SUM(nb_exemplaires), 0) AS total_copies,
            COALESCE(SUM(nb_disponibles), 0) AS available_copies
     FROM livres'
)->fetch();

$totalStudents = (int) $pdo->query(
    "SELECT COUNT(*) FROM utilisateurs WHERE role = 'etudiant'"
)->fetchColumn();

$categories = $pdo->query(
    'SELECT c.id, c.nom, c.description, COUNT(l.id) AS total_livres
     FROM categories c
     LEFT JOIN livres l ON l.categorie_id = c.id
     GROUP BY c.id, c.nom, c.description
     ORDER BY c.nom ASC'
)->fetchAll();

jsonResponse([
    'success' => true,
    'stats' => [
        'total_books'      => (int) ($bookStats['total_books'] ?? 0),
        'total_copies'     => (int) ($bookStats['total_copies'] ?? 0),
        'available_copies' => (int) ($bookStats['available_copies'] ?? 0),
        'total_students'   => $totalStudents,
        'total_categories' => count($categories),
    ],
    'categories' => array_map(static function (array $row): array {
        return [
            'id'           => (int) $row['id'],
            'nom'          => $row['nom'],
            'description'  => $row['description'] ?? '',
            'total_livres' => (int) $row['total_livres'],
        ];
    }, $categories),
]);
