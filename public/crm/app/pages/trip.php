<?php
declare(strict_types=1);
$id = (int) field($_GET, 'id', 10);
forgetOldTrips();
$t = row('SELECT t.*, u.name, v.title, v.lat, v.lng FROM trips t JOIN users u ON u.id = t.user_id LEFT JOIN visits v ON v.id = t.visit_id WHERE t.id = ?', [$id]);
if (!$t || ($me['role'] === 'engineer' && (int) $t['user_id'] !== (int) $me['id'])) {
    missing();
}
if ($isPost) {
    requireRole('admin');
    run('DELETE FROM trips WHERE id = ?', [$id]);
    audit("Deleted a trip of {$t['name']} from " . local($t['started_at']));
    redirect('trips', ['ok' => 'deleted']);
}
$all = tripPoints($id);
$path = array_map(static fn (array $p): array => [(float) $p['lat'], (float) $p['lng']], usefulPoints($all));
$gap = longestGap($all);
$end = $t['ended_at'] ?? $t['last_at'];
top($t['name'] . ', ' . local($t['started_at']), 'trips'); ?>
<dl class="facts"><div><dt>Going to</dt><dd><?= e($t['title'] ?? ($t['purpose'] ?: 'Not said')) ?></dd></div><div><dt>Distance</dt><dd><?= e(km($t['distance_m'])) ?></dd></div><div><dt>Started</dt><dd><?= e(local($t['started_at'], 'g:i a')) ?></dd></div><div><dt><?= $t['ended_at'] ? 'Stopped' : 'Last seen' ?></dt><dd><?= e(local($end, 'g:i a')) ?></dd></div></dl>
<?php if ($gap >= 5): ?><p class="notice warn">No position for up to <?= $gap ?> minutes on this trip. The phone was locked, the app was closed, or there was no GPS. The line is straight there, so the real distance may be longer.</p><?php endif;
if (!$path): ?><p class="quiet">No usable GPS positions arrived for this trip.</p><?php else: ?>
<div class="map tall" data-route="<?= e(json_encode(['path' => $path, 'to' => $t['lat'] !== null ? [(float) $t['lat'], (float) $t['lng']] : null])) ?>" role="application" aria-label="Map of the trip"></div>
<?php endif;
if ($me['role'] === 'admin'): ?><details class="danger"><summary>Delete this trip</summary><form method="post"><?php token() ?><button class="btn red">Delete for good</button></form></details><?php endif;
bottom();
