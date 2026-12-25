<?php
/**
 * BiblioUniv - Gestion des messages de contact (Admin)
 * Endpoint: /backend/admin/messages.php
 * GET  -> liste des messages
 * POST -> action=mark_read | mark_unread | delete
 */

require_once __DIR__ . '/../includes/auth_middleware.php';

requireRole('admin');
$pdo = getPDO();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $pdo->query(
        'SELECT id, nom, email, sujet, message, date_envoi, lu
         FROM messages
         ORDER BY lu ASC, date_envoi DESC'
    )->fetchAll();

    $messages = array_map(function ($row) {
        $row['id'] = (int) $row['id'];
        $row['lu'] = (int) $row['lu'];
        return $row;
    }, $rows);

    jsonResponse([
        'success'  => true,
        'messages' => $messages,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

$data = getRequestBody();
$id = (int) ($data['id'] ?? 0);
$action = trim((string) ($data['action'] ?? 'mark_read'));

if ($id <= 0) {
    jsonResponse(['success' => false, 'message' => 'Identifiant invalide.'], 400);
}

if ($action === 'mark_read') {
    $stmt = $pdo->prepare('UPDATE messages SET lu = 1 WHERE id = :id');
    $stmt->execute([':id' => $id]);
    jsonResponse(['success' => true, 'message' => 'Message marqué comme lu.']);
}

if ($action === 'mark_unread') {
    $stmt = $pdo->prepare('UPDATE messages SET lu = 0 WHERE id = :id');
    $stmt->execute([':id' => $id]);
    jsonResponse(['success' => true, 'message' => 'Message marqué comme non lu.']);
}

if ($action === 'delete') {
    $stmt = $pdo->prepare('DELETE FROM messages WHERE id = :id');
    $stmt->execute([':id' => $id]);
    jsonResponse(['success' => true, 'message' => 'Message supprimé.']);
}

jsonResponse(['success' => false, 'message' => 'Action non reconnue.'], 400);
