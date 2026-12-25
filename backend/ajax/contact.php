<?php
/**
 * BiblioUniv - Formulaire de contact AJAX (POST)
 * Endpoint: /backend/ajax/contact.php
 */

require_once __DIR__ . '/../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$nom     = sanitizeString($data['nom'] ?? '');
$email   = trim((string) ($data['email'] ?? ''));
$sujet   = sanitizeString($data['sujet'] ?? '');
$message = sanitizeString($data['message'] ?? '');

$errors = [];
if (mb_strlen($nom) < 2) {
    $errors['nom'] = 'Veuillez indiquer votre nom complet.';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Veuillez saisir une adresse email valide.';
}
if (mb_strlen($sujet) < 3) {
    $errors['sujet'] = 'Veuillez saisir un sujet d\'au moins 3 caractères.';
}
if (mb_strlen($message) < 10) {
    $errors['message'] = 'Le message doit contenir au moins 10 caractères.';
}

if (!empty($errors)) {
    jsonResponse([
        'success' => false,
        'message' => 'Veuillez corriger les champs du formulaire.',
        'errors'  => $errors,
    ], 422);
}

$pdo = getPDO();
$stmt = $pdo->prepare(
    'INSERT INTO messages (nom, email, sujet, message, lu) VALUES (:nom, :email, :sujet, :message, 0)'
);
$stmt->execute([
    ':nom'     => $nom,
    ':email'   => $email,
    ':sujet'   => $sujet,
    ':message' => $message,
]);

jsonResponse([
    'success' => true,
    'message' => 'Votre message a bien été envoyé ! L\'équipe de la bibliothèque vous répondra rapidement.',
], 201);
