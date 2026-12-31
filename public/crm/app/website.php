<?php
declare(strict_types=1);

/** The website's editable content, and the code that writes it into the public pages. */
const SITE = APP . '/site';

function siteDefaults(): array
{
    return json_decode((string) file_get_contents(SITE . '/content.json'), true, 32, JSON_THROW_ON_ERROR);
}

/** Saved values win; wording and labels always come from the current build. */
function siteContent(): array
{
    $d = siteDefaults();
    $saved = settings()['site'] ?? [];
    return array_merge($d, array_diff_key($saved, ['words' => 1, 'tileLabels' => 1]));
}

function fillRows(string $html, string $name, array $rows): string
{
    return preg_replace_callback("/(<!--r:$name-->)(.*?)(<!--\/r-->)/s", static fn (array $m): string => $m[1] . implode('', array_map(
        static fn (array $r): string => strtr($m[2], array_combine(array_map(static fn ($k) => "%%$k%%", array_keys($r)), array_map('e', $r))),
        $rows
    )) . $m[3], $html) ?? $html;
}

function fillPage(string $html, array $c): string
{
    $lang = str_contains(substr($html, 0, 200), '<html lang="ne"') ? 'ne' : 'en';
    $w = $c['words'][$lang];
    $year = static fn (string $y): string => $lang === 'ne' ? strtr($y, ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']) : $y;
    $jobs = array_map(static fn (array $j): array => [
        'place' => $j['place'], 'placeNe' => $j['placeNe'], 'work' => $j['work'], 'workNe' => $j['workNe'], 'proof' => $j['proof'], 'status' => $j['status'],
        'statusText' => $w['status'][$j['status']],
        'when' => str_replace('%Y', $year(substr($j['posted'], 0, 4)), $w['months'][(int) substr($j['posted'], 5, 2) - 1]),
    ], $c['jobs']);
    $html = fillRows(fillRows($html, 'team', $c['team']), 'jobs', $jobs);

    $texts = [
        'legal' => implode(' · ', array_filter([$c['registrationNo'] ? "Reg. {$c['registrationNo']}" : '', $c['panNo'] ? "PAN {$c['panNo']}" : ''])),
        'complaint' => $c['complaint'] ? "Complaints: {$c['complaint']}" : '',
    ];
    foreach ($c['tiles'] as $k => $n) {
        $texts["tile_$k"] = $n;
    }
    $html = preg_replace_callback('/<!--t:(\w+)-->.*?<!--\/t-->/s', static fn (array $m): string => "<!--t:{$m[1]}-->" . e($texts[$m[1]] ?? '') . '<!--/t-->', $html) ?? $html;

    $shown = static fn (string $n): string => substr($n, 0, 3) . '-' . substr($n, 3);
    return strtr($html, [
        '%%phone1_intl%%' => '977' . $c['phone1'], '%%phone1%%' => $shown($c['phone1']),
        '%%phone2_intl%%' => '977' . $c['phone2'], '%%phone2%%' => $shown($c['phone2']),
        '%%email%%' => e($c['email']),
    ]);
}

/** Writes every public page again. Returns how many were written. */
function publishSite(array $c, string $root): int
{
    $from = SITE . '/pages';
    $count = 0;
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($from, FilesystemIterator::SKIP_DOTS)) as $f) {
        $target = $root . substr($f->getPathname(), strlen($from));
        if (!is_dir(dirname($target))) {
            continue; // A page that was removed from the site on purpose.
        }
        // Write beside the page and swap, so a visitor never gets half a file.
        $tmp = $target . '.new';
        if (file_put_contents($tmp, fillPage((string) file_get_contents($f->getPathname()), $c)) === false || !rename($tmp, $target)) {
            throw new RuntimeException("Could not write $target");
        }
        $count++;
    }
    return $count;
}

/** Checks the admin form. Returns [content, list of problems]. */
function readSiteForm(array $post, array $current): array
{
    $bad = [];
    $list = static fn (string $k): array => is_array($post[$k] ?? null) ? array_filter($post[$k], 'is_array') : [];
    $c = $current;
    foreach (['phone1' => 'First phone', 'phone2' => 'Second phone'] as $k => $label) {
        $n = phone(field($post, $k, 20)) ?? '';
        preg_match('/^9[678]\d{8}$/', $n) ? $c[$k] = $n : $bad[] = "$label must be a 10 digit Nepali mobile number.";
    }
    $c['email'] = field($post, 'email', 120);
    if (!filter_var($c['email'], FILTER_VALIDATE_EMAIL)) {
        $bad[] = 'Enter a full email address.';
    }
    foreach (['registrationNo' => 40, 'panNo' => 20, 'complaint' => 120] as $k => $max) {
        $c[$k] = field($post, $k, $max);
    }
    foreach (array_keys($current['tiles']) as $k) {
        $n = field(is_array($post['tiles'] ?? null) ? $post['tiles'] : [], $k, 12);
        preg_match('/^(\d[\d,]*\+?)?$/', $n) ? $c['tiles'][$k] = $n : $bad[] = "{$current['tileLabels'][$k]}: use digits only, for example 120 or 1,200+.";
    }
    $c['team'] = [];
    foreach ($list('team') as $p) {
        $one = ['name' => field($p, 'name'), 'role' => field($p, 'role'), 'roleNe' => field($p, 'roleNe')];
        if ($one['name'] !== '') {
            $c['team'][] = ['name' => $one['name'], 'role' => $one['role'], 'roleNe' => $one['roleNe'] ?: $one['role']];
        }
    }
    $c['jobs'] = [];
    foreach ($list('jobs') as $j) {
        $one = [];
        foreach (['place' => 80, 'placeNe' => 80, 'work' => 120, 'workNe' => 120, 'posted' => 7, 'status' => 10, 'proof' => 300] as $k => $max) {
            $one[$k] = field($j, $k, $max);
        }
        if ($one['place'] === '') {
            continue;
        }
        if (!preg_match('/^20\d\d-(0[1-9]|1[0-2])$/', $one['posted']) || !in_array($one['status'], ['done', 'ongoing', 'started'], true) || !preg_match('#^https://[^\s"<>]+$#', $one['proof'])) {
            $bad[] = "{$one['place']}: needs a month, a status and a video link that starts with https://.";
        }
        $c['jobs'][] = ['placeNe' => $one['placeNe'] ?: $one['place'], 'workNe' => $one['workNe'] ?: $one['work']] + $one;
    }
    return [$c, $bad];
}
