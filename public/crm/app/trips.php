<?php
declare(strict_types=1);

const MAX_POINTS = 20000; // A full day of driving is under 10,000.
const MAX_ACCURACY = 100; // Metres. Worse fixes are kept but not used for distance.

/** Drops jitter: a phone on a table "moves" several metres a minute. */
function usefulPoints(array $points): array
{
    $out = [];
    foreach ($points as $p) {
        $last = $out[count($out) - 1] ?? null;
        if ((int) $p['accuracy'] > MAX_ACCURACY) {
            continue;
        }
        if (!$last || metres((float) $last['lat'], (float) $last['lng'], (float) $p['lat'], (float) $p['lng']) > max(15, min(40, (int) $p['accuracy']))) {
            $out[] = $p;
        }
    }
    return $out;
}

function routeLength(array $points): int
{
    $sum = 0.0;
    for ($i = 1, $n = count($points); $i < $n; $i++) {
        $sum += metres((float) $points[$i - 1]['lat'], (float) $points[$i - 1]['lng'], (float) $points[$i]['lat'], (float) $points[$i]['lng']);
    }
    return (int) round($sum);
}

function tripPoints(int $id, int $latest = MAX_POINTS): array
{
    return array_reverse(rows("SELECT at, lat, lng, accuracy FROM trip_points WHERE trip_id = ? ORDER BY at DESC LIMIT $latest", [$id]));
}

/** Longest time without a position, in minutes. Shows when the app was closed on the way. */
function longestGap(array $points): int
{
    $gap = 0;
    for ($i = 1, $n = count($points); $i < $n; $i++) {
        $gap = max($gap, strtotime($points[$i]['at']) - strtotime($points[$i - 1]['at']));
    }
    return intdiv($gap, 60);
}

const AHEAD = 300; // Seconds a phone clock may be fast.

/** Milliseconds from the phone -> UTC text, or null when it is not a believable time. */
function phoneTime(mixed $ms): ?string
{
    $s = is_int($ms) || is_float($ms) ? intdiv((int) $ms, 1000) : 0;
    return $s > time() - 7 * 86400 && $s < time() + AHEAD ? gmdate('Y-m-d H:i:s', $s) : null;
}

/** Stores one batch from an engineer's phone. Sending the same batch twice changes nothing. */
function syncTrip(int $userId, array $in): array
{
    $t = is_array($in['trip'] ?? null) ? $in['trip'] : [];
    $uuid = is_string($t['id'] ?? null) && preg_match('/^[0-9a-f-]{36}$/', $t['id']) ? $t['id'] : null;
    $start = phoneTime($t['started'] ?? null);
    $end = isset($t['ended']) ? phoneTime($t['ended']) : null;
    $points = is_array($in['points'] ?? null) ? array_slice($in['points'], 0, 500) : [];
    if (!$uuid || !$start || (isset($t['ended']) && !$end)) {
        json(['error' => 'bad trip'], 422);
    }
    $visit = value('SELECT id FROM visits WHERE id = ? AND engineer_id = ?', [(int) ($t['visit'] ?? 0), $userId]) ?: null;
    db()->beginTransaction();
    run('INSERT INTO trips (client_id, user_id, visit_id, purpose, started_at, last_at) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = id',
        [$uuid, $userId, $visit, field($t, 'purpose', 120), $start, $start]);
    $id = (int) value('SELECT id FROM trips WHERE user_id = ? AND client_id = ? FOR UPDATE', [$userId, $uuid]);
    $add = db()->prepare('INSERT IGNORE INTO trip_points VALUES (?, ?, ?, ?, ?)');
    $room = MAX_POINTS - (int) value('SELECT COUNT(*) FROM trip_points WHERE trip_id = ?', [$id]);
    $early = []; // From a phone whose clock is fast: the phone keeps these and sends them again.
    foreach (array_slice($points, 0, max(0, $room)) as $p) {
        if (is_array($p) && is_int($p['t'] ?? null) && $p['t'] / 1000 >= time() + AHEAD) {
            $early[] = $p['t'];
            continue;
        }
        $at = is_array($p) ? phoneTime($p['t'] ?? null) : null;
        $ok = $at && is_numeric($p['lat'] ?? null) && is_numeric($p['lng'] ?? null) && abs((float) $p['lat']) <= 90 && abs((float) $p['lng']) <= 180;
        if ($ok) {
            $add->execute([$id, $at, round((float) $p['lat'], 6), round((float) $p['lng'], 6), max(0, min(65000, (int) ($p['acc'] ?? 65000)))]);
        }
    }
    $all = tripPoints($id);
    $length = routeLength(usefulPoints($all));
    run('UPDATE trips SET distance_m = ?, last_at = ?, ended_at = COALESCE(ended_at, ?) WHERE id = ?', [$length, $all ? end($all)['at'] : $start, $early ? null : $end, $id]);
    // Someone can only be on one trip: an older one left open was never stopped.
    run('UPDATE trips SET ended_at = last_at WHERE user_id = ? AND ended_at IS NULL AND started_at < ?', [$userId, $start]);
    db()->commit();
    return ['ok' => true, 'distance' => $length, 'stored' => count($all), 'early' => $early, 'now' => time() * 1000];
}

/** Location history is personal: delete it once it is older than the office needs. */
function forgetOldTrips(): void
{
    run('DELETE FROM trips WHERE started_at < ?', [gmdate('Y-m-d H:i:s', time() - max(1, (int) settings()['keep_days']) * 86400)]);
}

function liveTrips(bool $withPath = true): array
{
    forgetOldTrips();
    $trips = rows('SELECT t.id, u.name, t.started_at, t.last_at, t.distance_m, COALESCE(v.title, t.purpose) AS title, v.lat AS to_lat, v.lng AS to_lng
        FROM trips t JOIN users u ON u.id = t.user_id LEFT JOIN visits v ON v.id = t.visit_id
        WHERE t.ended_at IS NULL AND u.active = 1 AND t.last_at > ? ORDER BY t.last_at DESC LIMIT 30', [gmdate('Y-m-d H:i:s', time() - 12 * 3600)]);
    return array_map(static fn (array $t): array => [
        'id' => (int) $t['id'], 'name' => $t['name'], 'title' => $t['title'], 'distance' => km($t['distance_m']),
        'seen' => local($t['last_at'], 'g:i a'), 'minutes' => intdiv(time() - strtotime($t['last_at']), 60),
        'to' => $t['to_lat'] !== null ? [(float) $t['to_lat'], (float) $t['to_lng']] : null,
        'path' => $withPath ? array_map(static fn (array $p): array => [(float) $p['lat'], (float) $p['lng']], usefulPoints(tripPoints((int) $t['id'], 1000))) : [],
    ], $trips);
}
