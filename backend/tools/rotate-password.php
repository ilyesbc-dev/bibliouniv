<?php
// Run explicitly on a trusted shell; never expose through HTTP.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../includes/db.php';
$email = $argv[1] ?? '';
$password = getenv('BIBLIO_NEW_PASSWORD');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === false ||
    strlen($password) < 12 || strlen($password) > 72 ||
    getenv('BIBLIO_ROTATE_CONFIRM') !== '1') {
    fwrite(STDERR, "Provide one account email, BIBLIO_NEW_PASSWORD (12–72 bytes), and BIBLIO_ROTATE_CONFIRM=1.\n");
    exit(1);
}
$pdo = getPDO();
$stmt = $pdo->prepare('UPDATE utilisateurs SET mot_de_passe = :hash WHERE email = :email');
$stmt->execute([':hash' => password_hash($password, PASSWORD_DEFAULT), ':email' => $email]);
if ($stmt->rowCount() !== 1) { fwrite(STDERR, "Account not found.\n"); exit(1); }
echo "Password rotated for the specified account.\n";
