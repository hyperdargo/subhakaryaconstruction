<?php
declare(strict_types=1);

const NOTICES = [
    'saved' => 'Saved.', 'added' => 'Added.', 'deleted' => 'Deleted.', 'installed' => 'Set up. Sign in with the account you just made.',
    'password' => 'Password changed. Other devices were signed out.', 'published' => 'Saved, and the website now shows it.',
];

function loginProblem(string $v): string { return preg_match('/^[a-z0-9._@+\-]{3,80}$/', $v) ? '' : 'The sign-in name needs 3 or more letters or digits, or an email address.'; }
function passwordProblem(string $v): string { return mb_strlen($v) >= 10 && strlen($v) <= 72 ? '' : 'The password needs 10 to 72 characters.'; }

function head(string $title): void
{
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store'); ?>
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title><?= e($title) ?> | Subhakarya office</title>
<link rel="manifest" href="/crm/track/manifest.webmanifest"><meta name="theme-color" content="#081044"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/crm/assets/leaflet/leaflet.css"><link rel="stylesheet" href="/crm/assets/app.css">
<script src="/crm/assets/leaflet/leaflet.js" defer></script><script src="/crm/assets/app.js" defer></script></head>
<?php }

function plainTop(string $title): void
{
    head($title);
    echo '<body class="plain"><main class="card"><p class="brand">Subhakarya <span>office</span></p><h1>' . e($title) . '</h1>';
    notice();
}
function plainBottom(): void { echo '</main></body></html>'; }

function notice(): void
{
    $k = field($_GET, 'ok', 20);
    if (isset(NOTICES[$k])) {
        echo '<p class="notice" role="status">' . e(NOTICES[$k]) . '</p>';
    }
}

function problems(array $bad): void
{
    if ($bad) {
        echo '<div class="problems" role="alert"><ul><li>' . implode('</li><li>', array_map('e', $bad)) . '</li></ul></div>';
    }
}

function menu(string $role): array
{
    $office = ['home' => 'Today', 'leads' => 'Customers', 'visits' => 'Site visits', 'live' => 'Live map', 'trips' => 'Trips'];
    return match ($role) {
        'admin' => $office + ['website' => 'Website', 'staff' => 'Staff', 'settings' => 'Settings', 'log' => 'Activity log'],
        'office' => $office,
        default => ['visits' => 'My visits', 'trips' => 'My trips'],
    };
}

function top(string $title, string $current): void
{
    $u = user();
    head($title); ?>
<body><a class="skip" href="#main">Skip to content</a>
<header class="side"><p class="brand">Subhakarya <span>office</span></p>
<nav aria-label="Office"><?php foreach (menu($u['role']) as $p => $label): ?><a href="/crm/?p=<?= $p ?>"<?= $p === $current ? ' aria-current="page"' : '' ?>><?= e($label) ?></a><?php endforeach ?>
<a href="/crm/track/">Track my trip</a></nav>
<div class="me"><b><?= e($u['name']) ?></b><a href="/crm/?p=password">Change password</a>
<form method="post" action="/crm/?p=logout"><?php token() ?><button class="link">Sign out</button></form></div></header>
<main id="main"><h1><?= e($title) ?></h1>
<?php notice();
}
function bottom(): void { echo '</main></body></html>'; }

function token(): void { echo '<input type="hidden" name="csrf" value="' . e(csrf()) . '">'; }

/** $attrs is always written by us, never user input. */
function input(string $label, string $name, mixed $value = '', string $attrs = '', string $hint = ''): void
{
    $id = 'f-' . trim(preg_replace('/\W+/', '-', $name) ?? '', '-');
    echo "<div class=\"field\"><label for=\"$id\">" . e($label) . "</label><input id=\"$id\" name=\"" . e($name) . '" value="' . e($value) . "\" $attrs" . ($hint ? " aria-describedby=\"$id-h\"" : '') . '>'
        . ($hint ? "<small id=\"$id-h\">" . e($hint) . '</small>' : '') . '</div>';
}
function area(string $label, string $name, string $value = '', int $rows = 4, string $hint = ''): void
{
    $id = 'f-' . $name;
    echo "<div class=\"field wide\"><label for=\"$id\">" . e($label) . "</label><textarea id=\"$id\" name=\"" . e($name) . "\" rows=\"$rows\"" . ($hint ? " aria-describedby=\"$id-h\"" : '') . '>' . e($value) . '</textarea>'
        . ($hint ? "<small id=\"$id-h\">" . e($hint) . '</small>' : '') . '</div>';
}
/** $options: value => label. A saved value that is no longer offered stays selectable. */
function select(string $label, string $name, array $options, mixed $value = ''): void
{
    $id = 'f-' . trim(preg_replace('/\W+/', '-', $name) ?? '', '-');
    if ((string) $value !== '' && !array_key_exists((string) $value, $options)) {
        $options[(string) $value] = (string) $value;
    }
    echo "<div class=\"field\"><label for=\"$id\">" . e($label) . "</label><select id=\"$id\" name=\"" . e($name) . '">';
    foreach ($options as $k => $text) {
        echo '<option value="' . e($k) . '"' . ((string) $k === (string) $value ? ' selected' : '') . '>' . e($text) . '</option>';
    }
    echo '</select></div>';
}
function same(array $list): array { return array_combine($list, $list); }
function people(string $role = ''): array
{
    return array_column($role ? rows('SELECT id, name FROM users WHERE active = 1 AND role = ? ORDER BY name', [$role]) : rows('SELECT id, name FROM users WHERE active = 1 ORDER BY name'), 'name', 'id');
}
/** Someone switched off since: still shown on their old records. */
function former(mixed $id): array { return $id ? array_column(rows('SELECT id, CONCAT(name, " (left)") AS name FROM users WHERE id = ? AND active = 0', [(int) $id]), 'name', 'id') : []; }
function rupees(mixed $n): string { return $n === null ? '' : 'Rs ' . number_format((int) $n); }
function dayText(?string $d): string { return $d ? (new DateTimeImmutable($d))->format('D j M') : ''; }

function missing(): never
{
    http_response_code(404);
    top('Not found', '');
    echo '<p>This record does not exist, or it was deleted.</p>';
    bottom();
    exit;
}
