<?php
declare(strict_types=1);
if ($isPost) {
    $do = field($_POST, 'do', 10);
    $bad = match ($do) {
        'add' => addPerson($_POST),
        'delete' => deletePerson((int) field($_POST, 'id', 10), (int) $me['id']),
        default => changePerson($_POST),
    };
    if (!$bad) {
        redirect('staff', ['ok' => ['add' => 'added', 'delete' => 'deleted'][$do] ?? 'saved']);
    }
}
top('Staff', 'staff');
problems($bad); ?>
<ul class="people"><?php foreach (rows('SELECT u.*, (SELECT COUNT(*) FROM trips t WHERE t.user_id = u.id) AS trips FROM users u ORDER BY u.active DESC, u.name') as $u): ?>
<li><details><summary><b><?= e($u['name']) ?></b> <span class="tag <?= $u['active'] ? '' : 'cancelled' ?>"><?= $u['active'] ? e(ucfirst($u['role'])) : 'Switched off' ?></span><small><?= e($u['login']) ?></small></summary>
<form method="post" class="grid"><?php token() ?><input type="hidden" name="id" value="<?= (int) $u['id'] ?>">
<label class="field">Role<select name="role"><?php foreach (ROLES as $k => $label): ?><option value="<?= $k ?>"<?= $k === $u['role'] ? ' selected' : '' ?>><?= e($label) ?></option><?php endforeach ?></select></label>
<label class="field">New password<input type="password" name="password" autocomplete="new-password" placeholder="Leave empty to keep it"></label>
<label class="check"><input type="checkbox" name="active" value="1"<?= $u['active'] ? ' checked' : '' ?>> Can sign in</label><button class="btn line">Save</button></form>
<?php if ((int) $u['id'] !== (int) $me['id']): ?><details class="danger"><summary>Delete <?= e($u['name']) ?></summary><p>This removes the account for good<?= $u['trips'] ? ', with its ' . (int) $u['trips'] . ' recorded ' . ((int) $u['trips'] === 1 ? 'trip' : 'trips') : '' ?>. Their customers and visits stay, with nobody assigned. If they have only left, untick "Can sign in" and press Save. That keeps everything.</p><form method="post"><?php token() ?><input type="hidden" name="do" value="delete"><input type="hidden" name="id" value="<?= (int) $u['id'] ?>"><button class="btn red">Delete for good</button></form></details><?php endif ?></details></li><?php endforeach ?></ul>
<h2>Add someone</h2><form method="post" class="grid"><?php token() ?><input type="hidden" name="do" value="add">
<?php input('Name', 'name', field($_POST, 'name'), 'required');
input('Email or username to sign in with', 'login', field($_POST, 'login'), 'required autocapitalize="none" autocomplete="off"');
input('Phone', 'phone', field($_POST, 'phone', 20), 'type="tel"');
select('Role', 'role', ROLES, 'engineer');
input('First password', 'password', '', 'type="password" required minlength="10" autocomplete="new-password"', '10 characters or more. They can change it after signing in.'); ?>
<button class="btn">Add</button></form>
<?php bottom();
