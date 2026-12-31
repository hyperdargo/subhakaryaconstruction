<?php
// Local stand-in for Apache: the same blocked folder, headers and index files as the .htaccess files.
$path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$root = $_SERVER['DOCUMENT_ROOT'];
if (preg_match('#^/crm/app(/|$)#', $path)) {
    http_response_code(403);
    return true;
}
$file = $root . $path;
if (is_dir($file)) {
    $file = rtrim($file, '/') . (is_file(rtrim($file, '/') . '/index.php') ? '/index.php' : '/index.html');
}
$rules = $root . (str_starts_with($path, '/crm') ? '/crm/.htaccess' : '/.htaccess');
preg_match('/Content-Security-Policy "([^"]+)"/', (string) file_get_contents($rules), $m);
header('Content-Security-Policy: ' . str_replace('; upgrade-insecure-requests', '', $m[1]));
if (!is_file($file)) {
    http_response_code(404);
    return true;
}
if (str_ends_with($file, '.php')) {
    chdir(dirname($file));
    require $file;
    return true;
}
$types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'svg' => 'image/svg+xml', 'webp' => 'image/webp', 'png' => 'image/png', 'woff2' => 'font/woff2', 'webmanifest' => 'application/manifest+json'];
header('Content-Type: ' . ($types[pathinfo($file, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
readfile($file);
return true;
