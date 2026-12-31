<?php
declare(strict_types=1);

/** "27.6915, 85.3420", or a long Google Maps link. In a link the pin (!3d..!4d..) wins over the middle of the view (@..). */
function place(string $typed): ?array
{
    $found = preg_match('/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/', $typed, $m) || preg_match('/(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})/', $typed, $m);
    if (!$found || abs((float) $m[1]) > 90 || abs((float) $m[2]) > 180) {
        return null;
    }
    return [round((float) $m[1], 6), round((float) $m[2], 6)];
}

/** Returns [values, problems]. */
function readVisit(array $post, ?int $keep = null): array
{
    $bad = [];
    $v = ['title' => field($post, 'title', 120), 'address' => field($post, 'address', 160), 'lat' => null, 'lng' => null, 'due_at' => toUtc(field($post, 'due_at', 16)), 'engineer_id' => null, 'status' => field($post, 'status', 10) ?: 'planned'];
    if ($v['title'] === '') {
        $bad[] = 'Say what the visit is for.';
    }
    if (!$v['due_at']) {
        $bad[] = 'Pick the day and time.';
    }
    if (!in_array($v['status'], ['planned', 'done', 'cancelled'], true)) {
        $v['status'] = 'planned';
    }
    $where = field($post, 'place', 3000);
    if ($where !== '') {
        $at = place($where);
        $at ? [$v['lat'], $v['lng']] = $at : $bad[] = 'Tap the map to set the location. Short map links do not contain the position.';
    }
    $id = (int) field($post, 'engineer_id', 10);
    if ($id && ($id === $keep || value('SELECT 1 FROM users WHERE id = ? AND active = 1', [$id]))) {
        $v['engineer_id'] = $id;
    }
    return [$v, $bad];
}

function saveVisit(?int $id, array $v): int
{
    if ($id) {
        run('UPDATE visits SET ' . implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($v))) . ' WHERE id = ?', [...array_values($v), $id]);
        return $id;
    }
    $v += ['report' => '', 'created_at' => now()];
    run('INSERT INTO visits (' . implode(', ', array_keys($v)) . ') VALUES (' . implode(', ', array_fill(0, count($v), '?')) . ')', array_values($v));
    return (int) db()->lastInsertId();
}

function findVisits(string $where, array $args, string $order = 'v.due_at', int $limit = 200): array
{
    return rows("SELECT v.*, u.name AS engineer, l.name AS customer, l.phone FROM visits v LEFT JOIN users u ON u.id = v.engineer_id LEFT JOIN leads l ON l.id = v.lead_id WHERE $where ORDER BY $order LIMIT $limit", $args);
}

function visitTable(array $list, string $empty): void
{
    if (!$list) {
        echo '<p class="quiet">' . e($empty) . '</p>';
        return;
    } ?>
<div class="scroll" tabindex="0" role="region" aria-label="Site visits"><table><thead><tr><th>When</th><th>Visit</th><th>Customer</th><th>Engineer</th><th>Status</th></tr></thead><tbody>
<?php foreach ($list as $v): $late = $v['status'] === 'planned' && $v['due_at'] < now(); ?>
<tr><td><?= e(local($v['due_at'])) ?></td><td><a href="/crm/?p=visit&amp;id=<?= (int) $v['id'] ?>"><?= e($v['title']) ?></a><small><?= e($v['address']) ?></small></td><td><?= e($v['customer']) ?></td><td><?= e($v['engineer'] ?? 'Nobody yet') ?></td><td><span class="tag <?= $late ? 'late' : e($v['status']) ?>"><?= $late ? 'Overdue' : ucfirst(e($v['status'])) ?></span></td></tr>
<?php endforeach ?></tbody></table></div>
<?php }
