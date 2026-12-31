<?php
declare(strict_types=1);
$id = (int) field($_GET, 'id', 10);
$lead = $id ? row('SELECT * FROM leads WHERE id = ?', [$id]) : null;
if ($id && !$lead) {
    missing();
}
$v = $lead ?? ['name' => '', 'phone' => '', 'email' => '', 'area' => '', 'work' => '', 'message' => '', 'source' => 'Phone', 'stage' => stages()[0], 'value_npr' => null, 'follow_up' => null, 'owner_id' => $me['id']];
if ($isPost) {
    $do = field($_POST, 'do', 10);
    if ($do === 'note' && $lead) {
        $body = field($_POST, 'body', 2000);
        if ($body !== '') {
            addNote($id, $body);
            run('UPDATE leads SET updated_at = ? WHERE id = ?', [now(), $id]);
        }
        redirect('lead', ['id' => $id, 'ok' => 'added']);
    }
    if ($do === 'delete' && $lead) {
        requireRole('admin');
        run('DELETE FROM leads WHERE id = ?', [$id]);
        audit("Deleted customer {$lead['name']}");
        redirect('leads', ['ok' => 'deleted']);
    }
    [$v, $bad] = readLead($_POST, isset($lead['owner_id']) ? (int) $lead['owner_id'] : null);
    if (!$bad) {
        $lead ? updateLead($lead, $v) : $id = insertLead($v);
        redirect('lead', ['id' => $id, 'ok' => 'saved']);
    }
}
$notes = $lead ? rows('SELECT n.body, n.created_at, u.name FROM lead_notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.lead_id = ? ORDER BY n.id DESC LIMIT 200', [$id]) : [];
top($lead ? $lead['name'] : 'Add a customer', 'leads');
problems($bad);
if ($lead): $intl = phoneIntl($lead['phone']); ?>
<p class="bar"><a class="btn" href="tel:<?= e($intl) ?>">Call <?= e($lead['phone']) ?></a><a class="btn line" href="https://wa.me/<?= e(ltrim($intl, '+')) ?>" target="_blank" rel="noopener">WhatsApp</a><?php if ($lead['email'] !== ''): ?><a class="btn line" href="mailto:<?= e($lead['email']) ?>">Email</a><?php endif ?><a class="btn line" href="/crm/?p=visit&amp;lead=<?= $id ?>">Plan a site visit</a></p>
<?php endif ?>
<div class="columns"><form method="post" class="grid"><?php token();
input('Name', 'name', $v['name'], 'required maxlength="80"');
input('Phone', 'phone', $v['phone'], 'type="tel" required');
input('Email', 'email', $v['email'], 'type="email" maxlength="120"');
input('Area', 'area', $v['area'], 'maxlength="80"');
select('Work', 'work', ['' => 'Not said'] + same(settings()['works']), $v['work']);
select('Stage', 'stage', same(stages()), $v['stage']);
input('Follow up on', 'follow_up', $v['follow_up'], 'type="date"');
select('Handled by', 'owner_id', ['' => 'Nobody yet'] + people() + former($v['owner_id']), $v['owner_id']);
input('Value in rupees', 'value_npr', $v['value_npr'], 'inputmode="numeric"');
select('How they found us', 'source', same(settings()['sources']), $v['source']);
area('What they need', 'message', $v['message']); ?>
<button class="btn">Save</button></form>
<?php if ($lead): ?><section><h2>Notes</h2><form method="post" class="stack"><?php token() ?><input type="hidden" name="do" value="note"><?php area('New note', 'body', '', 3) ?><button class="btn line">Add note</button></form>
<ol class="notes"><?php foreach ($notes as $n): ?><li><p><?= nl2br(e($n['body'])) ?></p><small><?= e($n['name'] ?? (str_starts_with($n['body'], 'New website enquiry') ? 'Website' : 'Former staff')) ?>, <?= e(local($n['created_at'])) ?></small></li><?php endforeach ?><li><p>Record created.</p><small><?= e($lead['source']) ?>, <?= e(local($lead['created_at'])) ?></small></li></ol></section><?php endif ?></div>
<?php if ($lead): ?><h2>Site visits</h2><?php visitTable(findVisits('v.lead_id = ?', [$id], 'v.due_at DESC'), 'No visits yet.');
if ($me['role'] === 'admin'): ?><details class="danger"><summary>Delete this customer</summary><p>This removes the record and its notes for good. Site visits stay, without the name and phone.</p><form method="post"><?php token() ?><input type="hidden" name="do" value="delete"><button class="btn red">Delete for good</button></form></details><?php endif; endif;
bottom();
