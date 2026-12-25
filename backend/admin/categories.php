<?php
/**
 * BiblioUniv - CRUD Catégories (Admin)
 * Endpoint: /backend/admin/categories.php
 * GET  -> liste des catégories avec nombre de livres
 * POST -> action=create | update | delete
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $pdo->query(
        'SELECT c.id, c.nom, c.description, COUNT(l.id) AS nb_livres
         FROM categories c
         LEFT JOIN livres l ON l.categorie_id = c.id
         GROUP BY c.id, c.nom, c.description
         ORDER BY c.nom ASC'
    )->fetchAll();
    jsonResponse(['success' => true, 'categories' => $rows]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$action = $_GET['action'] ?? $data['action'] ?? 'create';

if ($action === 'create') {
    $nom = sanitizeString($data['nom'] ?? '');
    $description = sanitizeString($data['description'] ?? '');

    if (mb_strlen($nom) < 2) {
        jsonResponse(['success' => false, 'message' => 'Le nom de la catégorie est obligatoire (min 2 caractères).'], 422);
    }

    $stmtCheck = $pdo->prepare('SELECT id FROM categories WHERE nom = :nom LIMIT 1');
    $stmtCheck->execute([':nom' => $nom]);
    if ($stmtCheck->fetch()) {
        jsonResponse(['success' => false, 'message' => 'Cette catégorie existe déjà.'], 409);
    }

    $stmt = $pdo->prepare('INSERT INTO categories (nom, description) VALUES (:nom, :desc)');
    $stmt->execute([':nom' => $nom, ':desc' => $description]);

    jsonResponse(['success' => true, 'message' => 'Catégorie ajoutée avec succès.', 'id' => (int) $pdo->lastInsertId()], 201);
}

if ($action === 'update') {
    $id = (int) ($data['id'] ?? 0);
    $nom = sanitizeString($data['nom'] ?? '');
    $description = sanitizeString($data['description'] ?? '');

    if ($id <= 0 || mb_strlen($nom) < 2) {
        jsonResponse(['success' => false, 'message' => 'Données invalides.'], 422);
    }

    $stmtCheck = $pdo->prepare('SELECT id FROM categories WHERE nom = :nom AND id <> :id LIMIT 1');
    $stmtCheck->execute([':nom' => $nom, ':id' => $id]);
    if ($stmtCheck->fetch()) {
        jsonResponse(['success' => false, 'message' => 'Une autre catégorie porte déjà ce nom.'], 409);
    }

    $stmt = $pdo->prepare('UPDATE categories SET nom = :nom, description = :desc WHERE id = :id');
    $stmt->execute([':nom' => $nom, ':desc' => $description, ':id' => $id]);

    jsonResponse(['success' => true, 'message' => 'Catégorie mise à jour avec succès.']);
}

if ($action === 'delete') {
    $id = (int) ($data['id'] ?? $_GET['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'Identifiant invalide.'], 400);
    }

    $stmtCount = $pdo->prepare('SELECT COUNT(*) FROM livres WHERE categorie_id = :id');
    $stmtCount->execute([':id' => $id]);
    if ((int) $stmtCount->fetchColumn() > 0) {
        jsonResponse([
            'success' => false,
            'message' => 'Impossible de supprimer cette catégorie car elle contient encore des livres.',
        ], 409);
    }

    $stmt = $pdo->prepare('DELETE FROM categories WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['success' => true, 'message' => 'Catégorie supprimée avec succès.']);
}

jsonResponse(['success' => false, 'message' => 'Action non reconnue.'], 400);
