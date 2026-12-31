<?php
declare(strict_types=1);
forgetOldTrips();
$mine = $me['role'] === 'engineer';
$who = $mine ? (int) $me['id'] : (int) field($_GET, 'person', 10);
$list = rows('SELECT t.*, u.name, v.title FROM trips t JOIN users u ON u.id = t.user_id LEFT JOIN visits v ON v.id = t.visit_id' . ($who ? ' WHERE t.user_id = ?' : '') . ' ORDER BY t.started_at DESC LIMIT 200', $who ? [$who] : []);
top($mine ? 'My trips' : 'Trips', 'trips');
if (!$mine): ?><form class="filter" method="get" action="/crm/"><input type="hidden" name="p" value="trips"><?php select('Person', 'person', ['' => 'Everyone'] + people(), $who ?: '') ?><button class="btn line">Show</button></form><?php endif ?>
<p class="quiet">Trips are deleted after <?= (int) settings()['keep_days'] ?> days.</p>
<?php if (!$list): ?><p class="quiet">No trips yet. They start when someone presses Start under Track my trip.</p><?php else: ?>
<div class="scroll" tabindex="0" role="region" aria-label="Trips"><table><thead><tr><th>Started</th><th>Person</th><th>Going to</th><th>Time</th><th class="num">Distance</th></tr></thead><tbody>
<?php foreach ($list as $t): $end = $t['ended_at'] ?? $t['last_at']; ?><tr><td><a href="/crm/?p=trip&amp;id=<?= (int) $t['id'] ?>"><?= e(local($t['started_at'])) ?></a></td><td><?= e($t['name']) ?></td><td><?= e($t['title'] ?? ($t['purpose'] ?: 'Not said')) ?></td><td><?= $t['ended_at'] ? intdiv(strtotime($end) - strtotime($t['started_at']), 60) . ' min' : 'Not stopped' ?></td><td class="num"><?= e(km($t['distance_m'])) ?></td></tr>
<?php endforeach ?></tbody></table></div><?php endif;
bottom();
