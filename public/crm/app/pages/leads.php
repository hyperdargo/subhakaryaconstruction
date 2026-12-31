<?php
declare(strict_types=1);
$stage = field($_GET, 'stage', 40);
$q = field($_GET, 'q');
$page = max(1, (int) field($_GET, 'page', 5));
$where = ['1'];
$args = [];
if ($stage === 'open') {
    $where[] = 'l.stage NOT IN ("Won", "Lost")';
} elseif ($stage !== '') {
    $where[] = 'l.stage = ?';
    $args[] = $stage;
}
if ($q !== '') {
    $like = '%' . addcslashes($q, '%_\\') . '%';
    $where[] = '(l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.area LIKE ?)';
    array_push($args, $like, $like, $like, $like);
}
$sql = implode(' AND ', $where);
$total = (int) value("SELECT COUNT(*) FROM leads l WHERE $sql", $args);
$list = rows("SELECT l.*, u.name AS owner FROM leads l LEFT JOIN users u ON u.id = l.owner_id WHERE $sql ORDER BY l.updated_at DESC, l.id DESC LIMIT 50 OFFSET " . ($page - 1) * 50, $args);
top('Customers', 'leads'); ?>
<div class="bar"><form class="filter" method="get" action="/crm/"><input type="hidden" name="p" value="leads">
<?php input('Name, phone, email or area', 'q', $q, 'type="search"');
select('Stage', 'stage', ['' => 'All', 'open' => 'All open'] + same(stages()), $stage); ?>
<button class="btn line">Show</button></form>
<a class="btn" href="/crm/?p=lead">Add a customer</a><?php if ($me['role'] === 'admin'): ?><a class="btn line" href="/crm/?p=export">Download as CSV</a><?php endif ?></div>
<p class="quiet"><?= $total ?> <?= $total === 1 ? 'customer' : 'customers' ?></p>
<?php if ($list): ?><div class="scroll" tabindex="0" role="region" aria-label="Customers"><table><thead><tr><th>Name</th><th>Phone</th><th>Work</th><th>Stage</th><th>Follow up</th><th>Handled by</th><th class="num">Value</th></tr></thead><tbody>
<?php foreach ($list as $l): ?><tr><td><a href="/crm/?p=lead&amp;id=<?= (int) $l['id'] ?>"><?= e($l['name']) ?></a><small><?= e($l['area']) ?></small></td><td><a href="tel:<?= e(phoneIntl($l['phone'])) ?>"><?= e($l['phone']) ?></a><?php if ($l['email'] !== ''): ?><small><a href="mailto:<?= e($l['email']) ?>"><?= e($l['email']) ?></a></small><?php endif ?></td><td><?= e($l['work']) ?></td><td><span class="tag <?= $l['stage'] === 'Won' ? 'done' : ($l['stage'] === 'Lost' ? 'cancelled' : '') ?>"><?= e($l['stage']) ?></span></td><td><?= e(dayText($l['follow_up'])) ?></td><td><?= e($l['owner']) ?></td><td class="num"><?= e(rupees($l['value_npr'])) ?></td></tr>
<?php endforeach ?></tbody></table></div><?php endif ?>
<?php if ($total > 50): ?><p class="pages"><?php for ($i = 1; $i <= min(100, (int) ceil($total / 50)); $i++): ?><a href="/crm/?<?= e(http_build_query(['p' => 'leads', 'q' => $q, 'stage' => $stage, 'page' => $i])) ?>"<?= $i === $page ? ' aria-current="page"' : '' ?>><?= $i ?></a> <?php endfor ?></p><?php endif;
bottom();
