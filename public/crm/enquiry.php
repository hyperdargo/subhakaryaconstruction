<?php
declare(strict_types=1);
require __DIR__ . '/app/core.php';
require __DIR__ . '/app/leads.php';

// The website form posts here. Answers are deliberately plain: a spammer learns nothing from them.
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json(['ok' => false], 405);
}
if (!is_file(CONFIG)) {
    json(['ok' => false], 503);
}
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== strtok($_SERVER['HTTP_HOST'] ?? '', ':')) {
    json(['ok' => false], 403);
}
if (field($_POST, 'website') !== '') {
    json(['ok' => true]); // Hidden field: only robots fill it in.
}
if (!allow('enquiry:' . ip(), 6, 60)) {
    json(['ok' => false], 429);
}
$v = ['name' => field($_POST, 'name'), 'phone' => phone(field($_POST, 'phone', 20)), 'email' => email(field($_POST, 'email', 120)), 'area' => field($_POST, 'area'), 'work' => field($_POST, 'work'), 'message' => field($_POST, 'message', 800)];
if (mb_strlen($v['name']) < 2 || $v['phone'] === null || $v['email'] === null || mb_strlen($v['area']) < 2 || field($_POST, 'consent') !== 'yes') {
    json(['ok' => false], 422);
}
if (!allow('enquiry:all', 300, 60)) {
    if (allow('enquiry:alarm', 1, 60)) {
        audit('More than 300 website enquiries in an hour. New ones are being refused.');
    }
    json(['ok' => false], 429);
}
upgrade();
receiveEnquiry($v);
json(['ok' => true]);
