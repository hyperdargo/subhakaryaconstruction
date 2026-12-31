<?php
declare(strict_types=1);
/** One entry per line, no blanks or repeats. */
$lines = static fn (string $k): array => array_slice(array_values(array_unique(array_filter(array_map(static fn ($l) => mb_substr(trim($l), 0, 40 * 2), explode("\n", field($_POST, $k, 3000)))))), 0, 40);
$current = settings();
if ($isPost) {
    $renames = [];
    $names = [];
    foreach (array_filter((array) ($_POST['stages'] ?? []), 'is_array') as $s) {
        $was = field($s, 'was', 40);
        $name = field($s, 'name', 40);
        if ($name === '' && $was !== '' && value('SELECT 1 FROM leads WHERE stage = ? LIMIT 1', [$was])) {
            $bad[] = "Customers are still in \"$was\". Move them first, then remove it.";
        }
        if ($name !== '') {
            $names[] = $name;
            in_array($was, $current['stages'], true) && $was !== $name ? $renames[$was] = $name : null;
        }
    }
    $lower = array_map('mb_strtolower', $names);
    if (!$names || count(array_unique($lower)) !== count($names) || array_intersect($lower, ['won', 'lost', 'open'])) {
        $bad[] = 'Every stage needs its own name. Won and Lost are always there already.';
    }
    $sources = $lines('sources');
    $works = $lines('works');
    $days = (int) field($_POST, 'keep_days', 4);
    if (!$sources || !$works) {
        $bad[] = 'Keep at least one entry in each list.';
    }
    if ($days < 1 || $days > 365) {
        $bad[] = 'Keep trips for 1 to 365 days.';
    }
    if (!$bad) {
        db()->beginTransaction();
        // One statement, so swapping two names cannot merge them.
        if ($renames) {
            $case = str_repeat(' WHEN ? THEN ?', count($renames));
            $pairs = array_merge(...array_map(null, array_keys($renames), array_values($renames)));
            run("UPDATE leads SET stage = CASE stage$case ELSE stage END", $pairs);
        }
        foreach (['stages' => $names, 'sources' => $sources, 'works' => $works, 'keep_days' => $days] as $k => $value) {
            saveSetting($k, $value);
        }
        audit('Changed the settings');
        db()->commit();
        redirect('settings', ['ok' => 'saved']);
    }
}
top('Settings', 'settings');
problems($bad); ?>
<form method="post" class="stack broad"><?php token() ?>
<h2>Customer stages</h2><p class="quiet">From first call to signed work. Renaming one renames it on every customer. Clear a name to remove it. Won and Lost are always at the end.</p>
<ol class="rows"><?php foreach ([...$current['stages'], ''] as $i => $s): ?><li><input type="hidden" name="stages[<?= $i ?>][was]" value="<?= e($s) ?>"><input name="stages[<?= $i ?>][name]" value="<?= e($s) ?>" maxlength="40" aria-label="Stage <?= $i + 1 ?>"<?= $s === '' ? ' placeholder="Add a stage"' : '' ?>></li><?php endforeach ?></ol>
<?php area('Kinds of work, one per line', 'works', implode("\n", $current['works']), 11);
area('How customers find us, one per line', 'sources', implode("\n", $current['sources']), 7);
input('Delete trips after this many days', 'keep_days', $current['keep_days'], 'type="number" min="1" max="365" required', 'Staff location is personal. Keep it only as long as you need it.'); ?>
<button class="btn">Save settings</button></form>
<?php bottom();
