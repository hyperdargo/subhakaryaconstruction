<?php
declare(strict_types=1);

function addNote(int $leadId, string $body, bool $byStaff = true): void
{
    run('INSERT INTO lead_notes (lead_id, user_id, body, created_at) VALUES (?, ?, ?, ?)', [$leadId, $byStaff ? user()['id'] ?? null : null, $body, now()]);
}

/** Reads and checks the lead form. Returns [values, problems]. */
function readLead(array $post, ?int $keep = null): array
{
    $bad = [];
    $v = ['name' => field($post, 'name'), 'phone' => phone(field($post, 'phone', 20)) ?? '', 'email' => email(field($post, 'email', 120)), 'area' => field($post, 'area'), 'work' => field($post, 'work'),
        'message' => field($post, 'message', 2000), 'source' => field($post, 'source', 40), 'stage' => field($post, 'stage', 40),
        'value_npr' => null, 'follow_up' => null, 'owner_id' => null];
    if (mb_strlen($v['name']) < 2) {
        $bad[] = 'Enter the customer\'s name.';
    }
    if ($v['phone'] === '') {
        $bad[] = 'Enter a full phone number. Outside Nepal, start with +.';
    }
    if ($v['email'] === null) {
        $v['email'] = field($post, 'email', 120);
        $bad[] = 'Check the email address, or leave it blank.';
    }
    if (!in_array($v['stage'], stages(), true)) {
        $v['stage'] = stages()[0];
    }
    $value = str_replace([',', ' '], '', field($post, 'value_npr', 20));
    if ($value !== '') {
        ctype_digit($value) && (int) $value <= 4000000000 ? $v['value_npr'] = (int) $value : $bad[] = 'Enter the value in rupees, digits only.';
    }
    $date = field($post, 'follow_up', 10);
    if ($date !== '') {
        DateTimeImmutable::createFromFormat('!Y-m-d', $date) ? $v['follow_up'] = $date : $bad[] = 'Pick the follow-up date again.';
    }
    $owner = (int) field($post, 'owner_id', 10);
    if ($owner && ($owner === $keep || value('SELECT 1 FROM users WHERE id = ? AND active = 1', [$owner]))) {
        $v['owner_id'] = $owner;
    }
    return [$v, $bad];
}

function insertLead(array $v): int
{
    $v += ['created_at' => now(), 'updated_at' => now()];
    run('INSERT INTO leads (' . implode(', ', array_keys($v)) . ') VALUES (' . implode(', ', array_fill(0, count($v), '?')) . ')', array_values($v));
    return (int) db()->lastInsertId();
}

function updateLead(array $old, array $v): void
{
    run('UPDATE leads SET ' . implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($v))) . ', updated_at = ? WHERE id = ?', [...array_values($v), now(), $old['id']]);
    if ($old['stage'] !== $v['stage']) {
        addNote((int) $old['id'], "Stage changed from {$old['stage']} to {$v['stage']}.");
    }
}

/** An enquiry from the public form. A repeat from someone we are already dealing with joins their record. */
function receiveEnquiry(array $v): void
{
    $open = value('SELECT id FROM leads WHERE phone = ? AND stage NOT IN ("Won", "Lost") ORDER BY id DESC LIMIT 1', [$v['phone']]);
    if ($open) {
        addNote((int) $open, "New website enquiry from this number.\nName: {$v['name']}\nEmail: " . ($v['email'] ?: 'not given') . "\nArea: {$v['area']}\nWork: {$v['work']}\n{$v['message']}", false);
        run('UPDATE leads SET updated_at = ?, email = IF(email = "", ?, email) WHERE id = ?', [now(), $v['email'], $open]);
        return;
    }
    insertLead($v + ['source' => 'Website', 'stage' => stages()[0]]);
}
