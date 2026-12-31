<?php
declare(strict_types=1);
require __DIR__ . '/app/core.php';
require __DIR__ . '/app/trips.php';

/** JSON for the engineer's phone app and the office map. */
if (!is_file(CONFIG)) {
    json(['error' => 'not installed'], 503);
}
$u = user();
if (!$u) {
    json(['error' => 'signed out'], 401);
}
$do = field($_GET, 'do', 20);

if ($do === 'me') {
    $from = toUtc(today() . 'T00:00');
    $visits = rows('SELECT v.id, v.title, v.address, v.lat, v.lng, v.due_at, l.name, l.phone FROM visits v LEFT JOIN leads l ON l.id = v.lead_id
        WHERE v.engineer_id = ? AND v.status = "planned" AND v.due_at < ? ORDER BY v.due_at LIMIT 30', [$u['id'], gmdate('Y-m-d H:i:s', strtotime($from) + 2 * 86400)]);
    json(['name' => $u['name'], 'user' => (int) $u['id'], 'csrf' => csrf(), 'now' => time() * 1000, 'keepDays' => (int) settings()['keep_days'], 'visits' => array_map(static fn (array $v): array => [
        'id' => (int) $v['id'], 'title' => $v['title'], 'address' => $v['address'], 'when' => local($v['due_at']), 'customer' => $v['name'], 'phone' => $v['phone'] ? phoneIntl($v['phone']) : null,
        'to' => $v['lat'] !== null ? [(float) $v['lat'], (float) $v['lng']] : null,
    ], $visits)]);
}
if ($do === 'live' && in_array($u['role'], ['admin', 'office'], true)) {
    json(['trips' => liveTrips()]);
}
if ($do === 'sync' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!csrfOk((string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) {
        json(['error' => 'csrf'], 403);
    }
    if (!allow("sync:{$u['id']}", 200, 10)) {
        json(['error' => 'slow down'], 429);
    }
    forgetOldTrips();
    $in = json_decode((string) file_get_contents('php://input', false, null, 0, 300000), true);
    json(syncTrip((int) $u['id'], is_array($in) ? $in : []));
}
json(['error' => 'not found'], 404);
