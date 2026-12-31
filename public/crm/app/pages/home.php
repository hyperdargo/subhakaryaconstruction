<?php
declare(strict_types=1);
$counts = array_column(rows('SELECT stage, COUNT(*) AS n FROM leads GROUP BY stage'), 'n', 'stage');
$due = rows('SELECT id, name, phone, area, stage, follow_up FROM leads WHERE follow_up <= ? AND stage NOT IN ("Won", "Lost") ORDER BY follow_up LIMIT 50', [today()]);
$fresh = rows('SELECT id, name, area, work, created_at FROM leads WHERE stage = ? ORDER BY id DESC LIMIT 8', [stages()[0]]);
$to = gmdate('Y-m-d H:i:s', strtotime((string) toUtc(today() . 'T00:00')) + 86400);
$visits = findVisits('v.status = "planned" AND v.due_at < ?', [$to]);
$out = liveTrips(false);
top('Today', 'home'); ?>
<ul class="stages"><?php foreach (stages() as $s): ?><li><a href="/crm/?p=leads&amp;stage=<?= e(rawurlencode($s)) ?>"><b><?= (int) ($counts[$s] ?? 0) ?></b><?= e($s) ?></a></li><?php endforeach ?></ul>
<div class="columns"><section><h2>Call back today</h2>
<?php if (!$due): ?><p class="quiet">Nobody is waiting for a call.</p><?php endif ?>
<ul class="list"><?php foreach ($due as $l): ?><li><a href="/crm/?p=lead&amp;id=<?= (int) $l['id'] ?>"><?= e($l['name']) ?></a><small><?= e($l['area']) ?>, <?= e($l['stage']) ?><?= $l['follow_up'] < today() ? ', due ' . e(dayText($l['follow_up'])) : '' ?></small><a class="btn small" href="tel:<?= e(phoneIntl($l['phone'])) ?>" aria-label="Call <?= e($l['name']) ?>">Call</a></li><?php endforeach ?></ul></section>
<section><h2>New enquiries</h2>
<?php if (!$fresh): ?><p class="quiet">No new enquiries. Ones from the website form land here.</p><?php endif ?>
<ul class="list"><?php foreach ($fresh as $l): ?><li><a href="/crm/?p=lead&amp;id=<?= (int) $l['id'] ?>"><?= e($l['name']) ?></a><small><?= e(implode(', ', array_filter([$l['area'], $l['work'], local($l['created_at'])]))) ?></small></li><?php endforeach ?></ul></section></div>
<h2>Visits today</h2><?php visitTable($visits, 'No visits planned for today.') ?>
<h2>On the road</h2>
<?php if (!$out): ?><p class="quiet">Nobody is tracking a trip right now.</p><?php else: ?>
<ul class="list"><?php foreach ($out as $t): ?><li><a href="/crm/?p=trip&amp;id=<?= (int) $t['id'] ?>"><?= e($t['name']) ?></a><small><?= e($t['title']) ?>, <?= e($t['distance']) ?>, last seen <?= e($t['seen']) ?></small></li><?php endforeach ?></ul><p><a href="/crm/?p=live">Open the live map</a></p>
<?php endif;
bottom();
