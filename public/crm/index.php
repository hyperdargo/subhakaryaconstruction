<?php
declare(strict_types=1);
require __DIR__ . '/app/core.php';
if (!is_file(CONFIG)) {
    header('Location: /crm/install.php');
    exit;
}
foreach (['ui', 'leads', 'trips', 'website', 'visits', 'staff'] as $f) {
    require __DIR__ . "/app/$f.php";
}

upgrade();

const OFFICE = ['admin', 'office'];
const EVERYONE = ['admin', 'office', 'engineer'];
// Page => who may open it. Anything not listed does not exist.
const PAGES = ['home' => OFFICE, 'leads' => OFFICE, 'lead' => OFFICE, 'export' => ['admin'], 'visits' => EVERYONE, 'visit' => EVERYONE, 'live' => OFFICE, 'trips' => EVERYONE, 'trip' => EVERYONE,
    'website' => ['admin'], 'staff' => ['admin'], 'settings' => ['admin'], 'log' => ['admin'], 'password' => EVERYONE];

$p = field($_GET, 'p', 20) ?: 'home';
$isPost = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
if ($p === 'login') {
    require APP . '/pages/login.php';
    exit;
}
if (!isset(PAGES[$p])) {
    if ($p === 'logout' && $isPost) {
        requirePost();
        signOut();
    }
    redirect(user() ? 'home' : 'login');
}
if ($p === 'home' && (user()['role'] ?? '') === 'engineer') {
    redirect('visits');
}
$me = requireRole(...PAGES[$p]);
if ($isPost) {
    requirePost();
}
$bad = [];
require APP . "/pages/$p.php";
