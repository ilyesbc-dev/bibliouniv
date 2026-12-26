<?php
// Pure CLI security regression tests: no database connection and no production data.
if (PHP_SAPI !== 'cli') exit(1);
require_once __DIR__ . '/../backend/includes/helpers.php';
require_once __DIR__ . '/../backend/includes/login_rate_limit.php';

function check(bool $condition, string $name): void {
    if (!$condition) {
        fwrite(STDERR, "FAIL: $name\n");
        exit(1);
    }
    echo "PASS: $name\n";
}

check(sanitizeString(' <script>alert(1)</script> ') === '&lt;script&gt;alert(1)&lt;/script&gt;', 'HTML escapes');
check(isset(handleCoverUpload(['error' => UPLOAD_ERR_INI_SIZE])['error']), 'upload error rejected');
check(isset(handleCoverUpload(['error' => UPLOAD_ERR_OK, 'size' => MAX_UPLOAD_SIZE + 1])['error']), 'oversize upload rejected');
check(handleCoverUpload(['error' => UPLOAD_ERR_NO_FILE])['filename'] === null, 'optional cover upload accepted');
$email = 'security-test-' . bin2hex(random_bytes(16)) . '@example.invalid';
throttleLogin($email, true);
$allowed = true;
for ($i = 0; $i < 8; $i++) {
    $allowed = $allowed && throttleLogin($email);
}
check($allowed, 'first eight login attempts permitted');
check(!throttleLogin($email), 'ninth login attempt throttled');
throttleLogin($email, true);
check(throttleLogin($email), 'successful login resets throttle');
