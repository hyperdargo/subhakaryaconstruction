<?php
declare(strict_types=1);
$c = siteContent();
if ($isPost) {
    [$c, $bad] = readSiteForm($_POST, $c);
    if (!$bad) {
        saveSetting('site', array_diff_key($c, ['words' => 1, 'tileLabels' => 1]));
        try {
            $n = publishSite($c, dirname(APP, 2));
            audit("Published the website ($n pages)");
            redirect('website', ['ok' => 'published']);
        } catch (RuntimeException $e) {
            error_log('CRM publish: ' . $e->getMessage());
            $bad = ['Saved, but the website files could not be written. In cPanel, check that public_html and its files belong to your account, then press the button again.'];
        }
    }
}
const JOB_STATUS = ['ongoing' => 'Ongoing', 'started' => 'Just started', 'done' => 'Finished'];
$person = static function (int|string $i, array $p): void { ?>
<li class="entry" data-row><?php input('Name', "team[$i][name]", $p['name']);
input('Role', "team[$i][role]", $p['role']);
input('Role in Nepali', "team[$i][roleNe]", $p['roleNe'], 'lang="ne"') ?><button type="button" class="link" data-up hidden>Move up</button><button type="button" class="link" data-remove hidden>Remove</button></li>
<?php };
$job = static function (int|string $i, array $j): void { ?>
<li class="entry" data-row><?php input('Place', "jobs[$i][place]", $j['place']);
input('Place in Nepali', "jobs[$i][placeNe]", $j['placeNe'], 'lang="ne"');
input('Work', "jobs[$i][work]", $j['work']);
input('Work in Nepali', "jobs[$i][workNe]", $j['workNe'], 'lang="ne"');
input('Month of the video', "jobs[$i][posted]", $j['posted'], 'type="month" placeholder="2026-12"');
select('Status', "jobs[$i][status]", JOB_STATUS, $j['status']);
input('Link to the video', "jobs[$i][proof]", $j['proof'], 'type="url" placeholder="https://"') ?><button type="button" class="link" data-up hidden>Move up</button><button type="button" class="link" data-remove hidden>Remove</button></li>
<?php };
$noPerson = ['name' => '', 'role' => '', 'roleNe' => ''];
$noJob = ['place' => '', 'placeNe' => '', 'work' => '', 'workNe' => '', 'posted' => '', 'status' => 'ongoing', 'proof' => ''];
top('Website', 'website');
problems($bad); ?>
<p class="quiet">Change it here and press Save and publish. The public site updates at once, in English and Nepali. <a href="/" target="_blank" rel="noopener">Open the website</a></p>
<form method="post" class="stack broad"><?php token() ?>
<h2>Contact</h2><div class="grid"><?php input('First phone (also used for WhatsApp)', 'phone1', $c['phone1'], 'type="tel" required');
input('Second phone', 'phone2', $c['phone2'], 'type="tel" required');
input('Email', 'email', $c['email'], 'type="email" required') ?></div>
<h2>Legal details in the footer</h2><div class="grid"><?php input('Company registration number', 'registrationNo', $c['registrationNo']);
input('PAN', 'panNo', $c['panNo'], 'inputmode="numeric"');
input('Complaints: name and phone', 'complaint', $c['complaint']) ?></div>
<h2>Numbers on the photo tiles</h2><p class="quiet">Only real totals you can show proof of. A tile with no number shows the photo and its name.</p><div class="grid"><?php foreach ($c['tiles'] as $k => $n) {
    input($c['tileLabels'][$k], "tiles[$k]", $n, 'placeholder="For example 120 or 1,200+"');
} ?></div>
<h2>Team</h2><ol class="entries" data-rows><?php foreach (array_values($c['team']) as $i => $p) { $person($i, $p); } $person('new', $noPerson) ?></ol><button type="button" class="btn line" data-add hidden>Add a person</button>
<h2>Recent sites</h2><ol class="entries" data-rows><?php foreach (array_values($c['jobs']) as $i => $j) { $job($i, $j); } $job('new', $noJob) ?></ol><button type="button" class="btn line" data-add hidden>Add a site</button>
<p class="sticky"><button class="btn">Save and publish</button></p></form>
<?php bottom();
