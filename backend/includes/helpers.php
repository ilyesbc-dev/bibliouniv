<?php
/**
 * BiblioUniv - Fonctions utilitaires communes & synchronisation des retards
 */

require_once __DIR__ . '/db.php';

/**
 * Envoie une réponse JSON standardisée et termine le script.
 */
function jsonResponse(array $data, int $statusCode = 200): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Récupère les données JSON du corps de la requête (ou $_POST en secours).
 */
function getRequestBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw) {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return $_POST;
}

/**
 * Nettoie une chaîne pour limiter les risques XSS à l'affichage / stockage.
 */
function sanitizeString(?string $value): string
{
    return htmlspecialchars(trim((string) $value), ENT_QUOTES, 'UTF-8');
}

/**
 * Synchronise automatiquement les emprunts en retard sans tâche cron.
 * Met à jour `emprunts.statut = 'en_retard'` là où la date prévue est dépassée
 * et que le livre n'a pas encore été retourné.
 */
function syncOverdueLoans(PDO $pdo): int
{
    $sql = "UPDATE emprunts
            SET statut = 'en_retard'
            WHERE date_retour_prevue < CURDATE()
              AND date_retour_effective IS NULL
              AND statut = 'en_cours'";
    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    return $stmt->rowCount();
}

/**
 * Retourne l'URL publique relative d'une image de couverture.
 */
function getCoverUrl(?string $filename): ?string
{
    if (!$filename) {
        return null;
    }
    $clean = basename($filename);
    if ($clean === '' || !file_exists(UPLOAD_DIR . $clean)) {
        return null;
    }
    return '/uploads/' . $clean;
}

/**
 * Valide et enregistre une image de couverture (JPG/PNG uniquement, max 2 Mo).
 * Retourne un tableau ['filename' => ...] ou ['error' => ...].
 */
function handleCoverUpload(array $file): array
{
    if (!isset($file['error']) || $file['error'] === UPLOAD_ERR_NO_FILE) {
        return ['filename' => null];
    }

    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['error' => 'Échec du téléversement de l\'image (code ' . (int) $file['error'] . ').'];
    }

    if (($file['size'] ?? 0) > MAX_UPLOAD_SIZE) {
        return ['error' => 'L\'image dépasse la taille maximale autorisée (2 Mo).'];
    }

    // Vérification du vrai type MIME via finfo
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
    ];

    if (!isset($allowedMimes[$mime])) {
        return ['error' => 'Format non autorisé. Seuls les fichiers JPG et PNG sont acceptés.'];
    }

    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0755, true);
    }

    $size = @getimagesize($file['tmp_name']);
    if (!$size || $size[0] > 5000 || $size[1] > 5000 || $size[0] < 1 || $size[1] < 1) {
        return ['error' => 'Dimensions de couverture invalides.'];
    }
    $extension = $allowedMimes[$mime];
    $uniqueName = 'cover_' . bin2hex(random_bytes(16)) . '.' . $extension;
    $destination = UPLOAD_DIR . $uniqueName;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        return ['error' => 'Impossible d\'enregistrer l\'image sur le serveur.'];
    }

    return ['filename' => $uniqueName];
}

/**
 * Supprime un ancien fichier de couverture du disque en toute sécurité.
 */
function deleteCoverFile(?string $filename): void
{
    if (!$filename) {
        return;
    }
    $path = UPLOAD_DIR . basename($filename);
    if (is_file($path)) {
        @unlink($path);
    }
}

/**
 * Compte les emprunts actifs (en_cours ou en_retard) et réservations en_attente d'un étudiant.
 */
function getStudentQuotaStats(PDO $pdo, int $userId): array
{
    $stmtLoans = $pdo->prepare(
        "SELECT
            SUM(CASE WHEN statut IN ('en_cours', 'en_retard') THEN 1 ELSE 0 END) AS active_loans,
            SUM(CASE WHEN statut = 'en_retard' THEN 1 ELSE 0 END) AS overdue_loans
         FROM emprunts
         WHERE utilisateur_id = :uid"
    );
    $stmtLoans->execute([':uid' => $userId]);
    $loanRow = $stmtLoans->fetch() ?: [];

    $stmtRes = $pdo->prepare(
        "SELECT COUNT(*) AS pending_reservations
         FROM reservations
         WHERE utilisateur_id = :uid AND statut = 'en_attente'"
    );
    $stmtRes->execute([':uid' => $userId]);
    $resRow = $stmtRes->fetch() ?: [];

    $activeLoans = (int) ($loanRow['active_loans'] ?? 0);
    $overdueLoans = (int) ($loanRow['overdue_loans'] ?? 0);
    $pendingRes = (int) ($resRow['pending_reservations'] ?? 0);

    return [
        'active_loans' => $activeLoans,
        'overdue_loans' => $overdueLoans,
        'pending_reservations' => $pendingRes,
        'total_active' => $activeLoans + $pendingRes,
    ];
}
