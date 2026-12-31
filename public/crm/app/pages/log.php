<?php
declare(strict_types=1);
top('Activity log', 'log');
$list = rows('SELECT a.action, a.created_at, u.name FROM audit a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 300'); ?>
<p class="quiet">Changes to the website, staff and settings, and anything deleted or downloaded.</p>
<?php if (!$list): ?><p class="quiet">Nothing yet.</p><?php endif ?>
<ul class="list"><?php foreach ($list as $a): ?><li><span><?= e($a['action']) ?></span><small><?= e($a['name'] ?? 'Someone') ?>, <?= e(local($a['created_at'])) ?></small></li><?php endforeach ?></ul>
<?php bottom();
