<?php
declare(strict_types=1);

require_once __DIR__ . '/visitor.php';

const APP = __DIR__;
const CONFIG = APP . '/config.php';
const ZONE = 'Asia/Kathmandu';
const COOKIE = 'skc_session';
const SESSION_DAYS = 30;

ini_set('display_errors', '0');
mb_internal_encoding('UTF-8');
date_default_timezone_set('UTC');

set_exception_handler(static function (Throwable $e): void {
    error_log('CRM: ' . $e->getMessage() . ' at ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: text/plain; charset=utf-8');
    }
    echo 'Something went wrong on the server. Please try again. If it keeps happening, ask your hosting provider for the PHP error log.';
});

/** Database ----------------------------------------------------------- */
function connect(array $c): PDO
{
    return new PDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        // The old name is deprecated from PHP 8.5.
        (class_exists('Pdo\Mysql') ? constant('Pdo\Mysql::ATTR_INIT_COMMAND') : constant('PDO::MYSQL_ATTR_INIT_COMMAND')) => "SET time_zone = '+00:00', sql_mode = 'STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION'",
    ]);
}

function db(): PDO
{
    static $pdo = null;
    return $pdo ??= connect(require CONFIG);
}

function run(string $sql, array $args = []): PDOStatement
{
    $s = db()->prepare($sql);
    $s->execute($args);
    return $s;
}
function rows(string $sql, array $args = []): array { return run($sql, $args)->fetchAll(); }
function row(string $sql, array $args = []): ?array { return run($sql, $args)->fetch() ?: null; }
function value(string $sql, array $args = []): mixed { return run($sql, $args)->fetchColumn(); }

/** Text and time ------------------------------------------------------- */
function e(mixed $v): string { return htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function now(): string { return gmdate('Y-m-d H:i:s'); }

function local(?string $utc, string $format = 'D j M, g:i a'): string
{
    return $utc ? (new DateTimeImmutable($utc))->setTimezone(new DateTimeZone(ZONE))->format($format) : '';
}

/** "2026-12-24T15:30" typed in Nepal time -> UTC for the database. */
function toUtc(string $typed): ?string
{
    $d = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $typed, new DateTimeZone(ZONE));
    return $d ? $d->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s') : null;
}

function today(): string { return (new DateTimeImmutable('now', new DateTimeZone(ZONE)))->format('Y-m-d'); }

/** One posted (or query) field: always a string, trimmed, control characters out, cut to length. */
function field(array $from, string $key, int $max = 80): string
{
    $v = $from[$key] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) {
        return '';
    }
    return mb_substr(trim(preg_replace('/[\x00-\x09\x0B-\x1F\x7F]/u', ' ', str_replace("\r\n", "\n", $v)) ?? ''), 0, $max);
}

/** Same rules as the website form, checked again because browsers can be bypassed. */
function phone(string $raw): ?string
{
    $latin = strtr($raw, array_combine(['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'], range('0', '9')));
    $digits = preg_replace('/\D/', '', $latin) ?? '';
    $home = preg_replace('/^(00)?977(?=\d{8,10}$)/', '', $digits) ?? '';
    if (preg_match('/^\s*(\+|00)(?!\s*977)/', $latin)) {
        $n = '+' . preg_replace('/^00/', '', $digits);
        return preg_match('/^\+[1-9]\d{7,14}$/', $n) ? $n : null;
    }
    return preg_match('/^(9[678]\d{8}|0?1\d{7}|0[2-9]\d{7})$/', $home) ? $home : null;
}

/** Email is optional: blank stays blank, null means it was typed wrong. */
function email(string $raw): ?string
{
    return $raw === '' || filter_var($raw, FILTER_VALIDATE_EMAIL) ? $raw : null;
}

function phoneIntl(string $n): string { return str_starts_with($n, '+') ? $n : '+977' . ltrim($n, '0'); }

/** Security --------------------------------------------------------------- */
function isLocal(): bool { return (bool) preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', (string) ($_SERVER['HTTP_HOST'] ?? '')); }

/** True while the bucket is under its limit. Each call counts as one try. */
function allow(string $bucket, int $limit, int $minutes): bool
{
    run('DELETE FROM throttle WHERE at < ?', [gmdate('Y-m-d H:i:s', time() - 86400)]);
    $since = gmdate('Y-m-d H:i:s', time() - $minutes * 60);
    if ((int) value('SELECT COUNT(*) FROM throttle WHERE bucket = ? AND at > ?', [$bucket, $since]) >= $limit) {
        return false;
    }
    run('INSERT INTO throttle (bucket, at) VALUES (?, ?)', [$bucket, now()]);
    return true;
}
/** One IPv6 customer owns a whole /64, so that is what gets counted. */
function ip(): string
{
    $ip = visitorIp($_SERVER);
    $raw = (string) @inet_pton($ip);
    return strlen($raw) === 16 ? bin2hex(substr($raw, 0, 8)) : $ip;
}

function setSessionCookie(string $token, int $expires): void
{
    setcookie(COOKIE, $token, ['expires' => $expires, 'path' => '/crm/', 'secure' => !isLocal(), 'httponly' => true, 'samesite' => 'Lax']);
}

function signIn(int $userId): void
{
    $token = bin2hex(random_bytes(32));
    $expires = time() + SESSION_DAYS * 86400;
    run('DELETE FROM sessions WHERE expires_at < ?', [now()]);
    run('INSERT INTO sessions VALUES (?, ?, ?)', [hash('sha256', $token), $userId, gmdate('Y-m-d H:i:s', $expires)]);
    setSessionCookie($token, $expires);
}

function sessionToken(): string
{
    $t = $_COOKIE[COOKIE] ?? '';
    return is_string($t) && preg_match('/^[0-9a-f]{64}$/', $t) ? $t : '';
}

function signOut(): void
{
    run('DELETE FROM sessions WHERE token_hash = ?', [hash('sha256', sessionToken())]);
    setSessionCookie('', 1);
}

function user(): ?array
{
    static $user = false;
    if ($user === false) {
        $t = sessionToken();
        $user = $t === '' ? null : row('SELECT u.id, u.name, u.role, u.login FROM sessions s JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1', [hash('sha256', $t), now()]);
    }
    return $user;
}

function csrf(): string { return hash_hmac('sha256', 'csrf', sessionToken()); }
function csrfOk(string $given): bool { return sessionToken() !== '' && hash_equals(csrf(), $given); }

/** Every form post passes through here before anything is changed. */
function requirePost(): void
{
    if (!csrfOk(field($_POST, 'csrf', 64))) {
        http_response_code(403);
        exit('This page was open too long. Go back, reload it and try again.');
    }
}

function requireRole(string ...$roles): array
{
    $u = user();
    if (!$u) {
        redirect('login');
    }
    if (!in_array($u['role'], $roles, true)) {
        http_response_code(403);
        exit('Your account cannot open this page.');
    }
    return $u;
}


function redirect(string $page, array $query = []): never
{
    header('Location: /crm/?' . http_build_query(['p' => $page] + $query));
    exit;
}

function audit(string $action): void
{
    run('INSERT INTO audit (user_id, action, created_at) VALUES (?, ?, ?)', [user()['id'] ?? null, mb_substr($action, 0, 160), now()]);
}

/** Settings ------------------------------------------------------------- */
function settings(): array
{
    static $all = null;
    if ($all === null) {
        $all = ['stages' => ['New', 'Contacted', 'Visit planned', 'Estimate sent', 'Work in progress'],
            'sources' => ['Website', 'Phone', 'WhatsApp', 'Facebook', 'TikTok', 'Referral', 'Walk-in'],
            'works' => ['Seepage inspection', 'Terrace waterproofing', 'House construction or renovation', 'Bathroom renovation', 'Terrace remodelling', 'Interior design', 'Painting', 'Plumbing', 'Structure inspection', 'Termite inspection', 'Something else'],
            'keep_days' => 90];
        foreach (rows('SELECT name, body FROM settings') as $s) {
            $all[$s['name']] = json_decode($s['body'], true);
        }
    }
    return $all;
}
/** Won and Lost always exist, so reports keep working whatever the other stages are called. */
function stages(): array { return [...settings()['stages'], 'Won', 'Lost']; }
function saveSetting(string $name, mixed $body): void
{
    run('REPLACE INTO settings VALUES (?, ?)', [$name, json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
}

/** Brings a database made by an older version up to date. Runs once, then costs nothing. */
function upgrade(): void
{
    if ((int) (settings()['schema'] ?? 1) >= 2) {
        return;
    }
    if (!value('SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = "leads" AND column_name = "email"')) {
        try {
            db()->exec('ALTER TABLE leads ADD COLUMN email VARCHAR(120) NOT NULL DEFAULT "" AFTER phone');
        } catch (PDOException $e) {
            if ($e->getCode() !== '42S21') { // Another visitor added it a moment ago.
                throw $e;
            }
        }
    }
    saveSetting('schema', 2);
}

/** Metres between two points. */
function metres(float $aLat, float $aLng, float $bLat, float $bLng): float
{
    $h = sin(deg2rad($bLat - $aLat) / 2) ** 2 + cos(deg2rad($aLat)) * cos(deg2rad($bLat)) * sin(deg2rad($bLng - $aLng) / 2) ** 2;
    return 12742000 * asin(min(1, sqrt($h)));
}
function km(int|string $m): string { return number_format((int) $m / 1000, 1) . ' km'; }

function json(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
