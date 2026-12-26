<?php
/**
 * BiblioUniv - Vérification d'unicité en temps réel (AJAX GET/POST)
 * Endpoint: /backend/ajax/check_unique.php?field=email&value=...
 */

define('BIBLIO_PUBLIC_READ', true);
require_once __DIR__ . '/../includes/helpers.php';

$field = trim((string) ($_GET['field'] ?? $_POST['field'] ?? ''));
$value = trim((string) ($_GET['value'] ?? $_POST['value'] ?? ''));

$allowedFields = ['email', 'matricule'];
if (!in_array($field, $allowedFields, true)) {
    jsonResponse([
        'success' => false,
        'message' => 'Champ invalide. Utilisez "email" ou "matricule".',
    ], 400);
}

if ($value === '') {
    jsonResponse([
        'success'   => true,
        'field'     => $field,
        'available' => true,
    ]);
}

$pdo = getPDO();
// Le nom de colonne est strictement validé via $allowedFields (liste blanche)
$stmt = $pdo->prepare("SELECT id FROM utilisateurs WHERE {$field} = :value LIMIT 1");
$stmt->execute([':value' => $value]);
$exists = (bool) $stmt->fetch();

jsonResponse([
    'success'   => true,
    'field'     => $field,
    'available' => !$exists,
    'message'   => $exists
        ? ($field === 'email' ? 'Cette adresse email est déjà utilisée.' : 'Ce matricule est déjà enregistré.')
        : 'Disponible.',
]);
