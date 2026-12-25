<?php
/**
 * BiblioUniv - CRUD Livres avec upload d'image de couverture (Admin)
 * Endpoint: /backend/admin/livres.php
 * GET                       -> liste complète des livres (avec filtre q optionnel)
 * POST ?action=create       -> ajout (multipart/form-data)
 * POST ?action=update       -> modification (multipart/form-data)
 * POST/DELETE ?action=delete -> suppression AJAX + unlink() de l'ancienne couverture
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $q = trim((string) ($_GET['q'] ?? ''));
    $params = [];
    $where = '';
    if ($q !== '') {
        $where = 'WHERE l.titre LIKE :q1 OR l.auteur LIKE :q2 OR l.isbn LIKE :q3';
        $like = '%' . $q . '%';
        $params = [':q1' => $like, ':q2' => $like, ':q3' => $like];
    }

    $sql = "SELECT l.*, c.nom AS categorie_nom
            FROM livres l
            INNER JOIN categories c ON c.id = l.categorie_id
            {$where}
            ORDER BY l.date_ajout DESC, l.id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $books = array_map(function (array $row): array {
        $row['id'] = (int) $row['id'];
        $row['categorie_id'] = (int) $row['categorie_id'];
        $row['nb_exemplaires'] = (int) $row['nb_exemplaires'];
        $row['nb_disponibles'] = (int) $row['nb_disponibles'];
        $row['annee'] = $row['annee'] !== null ? (int) $row['annee'] : null;
        $row['couverture_url'] = getCoverUrl($row['couverture']);
        return $row;
    }, $stmt->fetchAll());

    $categories = $pdo->query('SELECT id, nom FROM categories ORDER BY nom ASC')->fetchAll();

    jsonResponse([
        'success'    => true,
        'books'      => $books,
        'categories' => $categories,
    ]);
}

$data = !empty($_POST) ? $_POST : getRequestBody();
$action = $_GET['action'] ?? $data['action'] ?? 'create';

if ($action === 'delete') {
    $id = (int) ($data['id'] ?? $_GET['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'Identifiant de livre invalide.'], 400);
    }

    $stmtFind = $pdo->prepare('SELECT id, titre, couverture FROM livres WHERE id = :id LIMIT 1');
    $stmtFind->execute([':id' => $id]);
    $book = $stmtFind->fetch();

    if (!$book) {
        jsonResponse(['success' => false, 'message' => 'Livre introuvable.'], 404);
    }

    // Supprimer la couverture du disque si elle existe
    deleteCoverFile($book['couverture']);

    $stmtDel = $pdo->prepare('DELETE FROM livres WHERE id = :id');
    $stmtDel->execute([':id' => $id]);

    jsonResponse([
        'success' => true,
        'message' => 'Le livre « ' . $book['titre'] . ' » a été supprimé avec succès.',
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$titre         = sanitizeString($data['titre'] ?? '');
$auteur        = sanitizeString($data['auteur'] ?? '');
$editeur       = sanitizeString($data['editeur'] ?? '');
$annee         = ($data['annee'] ?? '') !== '' ? (int) $data['annee'] : null;
$isbn          = sanitizeString($data['isbn'] ?? '');
$resume        = sanitizeString($data['resume'] ?? '');
$categorieId   = (int) ($data['categorie_id'] ?? 0);
$nbExemplaires = max(1, (int) ($data['nb_exemplaires'] ?? 1));
$nbDisponibles = isset($data['nb_disponibles']) && $data['nb_disponibles'] !== ''
    ? max(0, min($nbExemplaires, (int) $data['nb_disponibles']))
    : $nbExemplaires;

if (mb_strlen($titre) < 2 || mb_strlen($auteur) < 2 || $categorieId <= 0) {
    jsonResponse([
        'success' => false,
        'message' => 'Le titre, l\'auteur et la catégorie sont obligatoires.',
    ], 422);
}

// Vérifier que la catégorie existe
$stmtCat = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
$stmtCat->execute([':id' => $categorieId]);
if (!$stmtCat->fetch()) {
    jsonResponse(['success' => false, 'message' => 'Catégorie introuvable.'], 404);
}

// Gestion de l'upload d'image de couverture
$uploadedCover = null;
if (!empty($_FILES['couverture']) && $_FILES['couverture']['error'] !== UPLOAD_ERR_NO_FILE) {
    $uploadResult = handleCoverUpload($_FILES['couverture']);
    if (!empty($uploadResult['error'])) {
        jsonResponse(['success' => false, 'message' => $uploadResult['error']], 422);
    }
    $uploadedCover = $uploadResult['filename'];
}

if ($action === 'create') {
    $stmt = $pdo->prepare(
        'INSERT INTO livres (titre, auteur, editeur, annee, isbn, resume, couverture, nb_exemplaires, nb_disponibles, categorie_id)
         VALUES (:titre, :auteur, :editeur, :annee, :isbn, :resume, :couverture, :nb_ex, :nb_disp, :cat_id)'
    );
    $stmt->execute([
        ':titre'      => $titre,
        ':auteur'     => $auteur,
        ':editeur'    => $editeur,
        ':annee'      => $annee,
        ':isbn'       => $isbn,
        ':resume'     => $resume,
        ':couverture' => $uploadedCover,
        ':nb_ex'      => $nbExemplaires,
        ':nb_disp'    => $nbDisponibles,
        ':cat_id'     => $categorieId,
    ]);

    jsonResponse([
        'success' => true,
        'message' => 'Livre ajouté au catalogue avec succès.',
        'id'      => (int) $pdo->lastInsertId(),
    ], 201);
}

if ($action === 'update') {
    $id = (int) ($data['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'Identifiant de livre invalide.'], 400);
    }

    $stmtOld = $pdo->prepare('SELECT couverture FROM livres WHERE id = :id LIMIT 1');
    $stmtOld->execute([':id' => $id]);
    $existing = $stmtOld->fetch();
    if (!$existing) {
        if ($uploadedCover) {
            deleteCoverFile($uploadedCover);
        }
        jsonResponse(['success' => false, 'message' => 'Livre introuvable.'], 404);
    }

    $coverToSave = $existing['couverture'];
    if ($uploadedCover !== null) {
        deleteCoverFile($existing['couverture']);
        $coverToSave = $uploadedCover;
    }

    $stmt = $pdo->prepare(
        'UPDATE livres
         SET titre = :titre, auteur = :auteur, editeur = :editeur, annee = :annee,
             isbn = :isbn, resume = :resume, couverture = :couverture,
             nb_exemplaires = :nb_ex, nb_disponibles = :nb_disp, categorie_id = :cat_id
         WHERE id = :id'
    );
    $stmt->execute([
        ':titre'      => $titre,
        ':auteur'     => $auteur,
        ':editeur'    => $editeur,
        ':annee'      => $annee,
        ':isbn'       => $isbn,
        ':resume'     => $resume,
        ':couverture' => $coverToSave,
        ':nb_ex'      => $nbExemplaires,
        ':nb_disp'    => $nbDisponibles,
        ':cat_id'     => $categorieId,
        ':id'         => $id,
    ]);

    jsonResponse([
        'success' => true,
        'message' => 'Livre mis à jour avec succès.',
    ]);
}

jsonResponse(['success' => false, 'message' => 'Action non reconnue.'], 400);
