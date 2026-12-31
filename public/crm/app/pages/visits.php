<?php
declare(strict_types=1);
$mine = $me['role'] === 'engineer';
$who = $mine ? (int) $me['id'] : (int) field($_GET, 'engineer', 10);
$only = $who ? ' AND v.engineer_id = ?' : '';
$args = $who ? [$who] : [];
$open = findVisits("v.status = 'planned'$only", $args);
$past = findVisits("v.status <> 'planned'$only", $args, 'v.due_at DESC', 50);
top($mine ? 'My visits' : 'Site visits', 'visits');
if (!$mine): ?><div class="bar"><form class="filter" method="get" action="/crm/"><input type="hidden" name="p" value="visits"><?php select('Engineer', 'engineer', ['' => 'Everyone'] + people(), $who ?: '') ?><button class="btn line">Show</button></form><a class="btn" href="/crm/?p=visit">Plan a visit</a></div><?php endif ?>
<h2>Planned</h2><?php visitTable($open, 'No visits planned.') ?>
<h2>Finished and cancelled</h2><?php visitTable($past, 'Nothing here yet.');
bottom();
