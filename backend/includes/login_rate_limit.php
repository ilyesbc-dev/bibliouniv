<?php
// Single-instance, short-lived account throttle; never stores passwords or raw email addresses.
function throttleLogin(string $email, bool $reset = false): bool {
    $dir = sys_get_temp_dir() . '/bibliouniv-login-rate';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) return false;
    $path = $dir . '/' . substr(hash('sha256', strtolower($email)), 0, 4) . '.json';
    $file = @fopen($path, 'c+');
    if (!$file) return false;
    if (!flock($file, LOCK_EX)) { fclose($file); return false; }
    $now = time();
    $state = json_decode(stream_get_contents($file), true);
    if (!is_array($state) || ($state['until'] ?? 0) <= $now || $reset) {
        $state = ['until' => $now + 300, 'count' => 0];
    }
    $allowed = $state['count'] < 8;
    if (!$reset && $allowed) $state['count']++;
    rewind($file);
    ftruncate($file, 0);
    fwrite($file, json_encode($state));
    fflush($file);
    flock($file, LOCK_UN);
    fclose($file);
    return $allowed;
}
