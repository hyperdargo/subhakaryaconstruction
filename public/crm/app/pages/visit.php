<?php
declare(strict_types=1);
$id = (int) field($_GET, 'id', 10);
$office = in_array($me['role'], OFFICE, true);
$visit = $id ? (findVisits('v.id = ?', [$id])[0] ?? null) : null;
if (($id && !$visit) || (!$office && (!$visit || (int) $visit['engineer_id'] !== (int) $me['id']))) {
    missing();
}
if ($isPost && field($_POST, 'do', 10) === 'report' && $visit) {
    $report = field($_POST, 'report', 8000);
    $status = field($_POST, 'finish', 1) === '1' ? 'done' : $visit['status'];
    run('UPDATE visits SET report = ?, status = ? WHERE id = ?', [$report, $status, $id]);
    if ($visit['lead_id'] && $status === 'done' && $visit['status'] !== 'done') {
        addNote((int) $visit['lead_id'], "Site visit finished: {$visit['title']}." . ($report !== '' ? "\n$report" : ''));
    }
    redirect('visit', ['id' => $id, 'ok' => 'saved']);
}
$lead = $visit ? null : row('SELECT id, name, phone, area, work FROM leads WHERE id = ?', [(int) field($_GET, 'lead', 10)]);
$v = $visit ?? ['title' => $lead['work'] ?? '', 'address' => $lead['area'] ?? '', 'lat' => null, 'lng' => null, 'due_at' => null, 'engineer_id' => '', 'status' => 'planned'];
if ($isPost) {
    requireRole(...OFFICE);
    [$new, $bad] = readVisit($_POST, isset($visit['engineer_id']) ? (int) $visit['engineer_id'] : null);
    if (!$bad) {
        $saved = saveVisit($id ?: null, $new + ($lead ? ['lead_id' => $lead['id']] : []));
        redirect('visit', ['id' => $saved, 'ok' => 'saved']);
    }
    $v = array_merge($v, $new);
}
$spot = $v['lat'] !== null ? $v['lat'] . ', ' . $v['lng'] : '';
top($visit ? $visit['title'] : 'Plan a visit', 'visits');
problems($bad);
if ($visit): ?><p class="bar"><?php if ($visit['phone']): ?><a class="btn" href="tel:<?= e(phoneIntl($visit['phone'])) ?>">Call <?= e($visit['customer']) ?></a><?php endif;
if ($visit['lat'] !== null): ?><a class="btn line" href="https://www.google.com/maps/dir/?api=1&amp;destination=<?= e($visit['lat'] . ',' . $visit['lng']) ?>" target="_blank" rel="noopener">Directions</a><?php endif;
if ($office && $visit['lead_id']): ?><a class="btn line" href="/crm/?p=lead&amp;id=<?= (int) $visit['lead_id'] ?>">Customer record</a><?php endif ?></p>
<?php elseif ($lead): ?><p>For <b><?= e($lead['name']) ?></b>, <?= e($lead['phone']) ?></p><?php endif;
if ($office): ?><form method="post" class="grid"><?php token();
input('What for', 'title', $v['title'], 'required maxlength="120"');
input('Day and time', 'due_at', local($v['due_at'], 'Y-m-d\TH:i'), 'type="datetime-local" required');
select('Engineer', 'engineer_id', ['' => 'Decide later'] + people() + former($v['engineer_id']), $v['engineer_id']);
select('Status', 'status', ['planned' => 'Planned', 'done' => 'Done', 'cancelled' => 'Cancelled'], $v['status']);
input('Address', 'address', $v['address'], 'maxlength="160"');
input('Location', 'place', $spot, 'data-place placeholder="Tap the map below"', 'Tap the map, or paste a long Google Maps link.'); ?>
<div class="map wide" data-pick role="application" aria-label="Map to pick the location"></div><button class="btn">Save visit</button></form>
<?php else: ?><p><?= e(local($visit['due_at'])) ?><br><?= e($visit['address']) ?></p><?php endif;
if ($visit): ?><h2>Site report</h2><form method="post" class="stack"><?php token() ?><input type="hidden" name="do" value="report"><?php area('What you found and what is needed', 'report', $visit['report'], 7) ?>
<?php if ($visit['status'] !== 'done'): ?><label class="check"><input type="checkbox" name="finish" value="1"> The visit is finished</label><?php endif ?><button class="btn line">Save report</button></form>
<?php endif;
bottom();
