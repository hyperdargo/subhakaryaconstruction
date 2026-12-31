<?php
declare(strict_types=1);

const ROLES = ['admin' => 'Admin: everything', 'office' => 'Office: customers, visits, trips', 'engineer' => 'Engineer: own visits and trips'];

/** Adds someone. Returns the problems, empty when it worked. */
function addPerson(array $post): array
{
    $name = field($post, 'name');
    $login = mb_strtolower(field($post, 'login'));
    $role = field($post, 'role', 10);
    $pass = is_string($post['password'] ?? null) ? $post['password'] : '';
    $bad = array_filter([mb_strlen($name) < 2 ? 'Enter the name.' : '', loginProblem($login), passwordProblem($pass), isset(ROLES[$role]) ? '' : 'Pick a role.']);
    if (!$bad && value('SELECT 1 FROM users WHERE login = ?', [$login])) {
        $bad[] = 'Someone already signs in with that name.';
    }
    if (!$bad) {
        run('INSERT INTO users (name, login, phone, role, pass_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)', [$name, $login, phone(field($post, 'phone', 20)) ?? '', $role, password_hash($pass, PASSWORD_DEFAULT), now()]);
        audit("Added $name as $role");
    }
    return $bad;
}

/** Changes role, active state and, when typed, the password. */
function changePerson(array $post): array
{
    $u = row('SELECT * FROM users WHERE id = ?', [(int) field($post, 'id', 10)]);
    $role = field($post, 'role', 10);
    $active = field($post, 'active', 1) === '1' ? 1 : 0;
    $pass = is_string($post['password'] ?? null) ? $post['password'] : '';
    if (!$u || !isset(ROLES[$role])) {
        return ['That person was not found.'];
    }
    if ($pass !== '' && passwordProblem($pass)) {
        return [passwordProblem($pass)];
    }
    db()->beginTransaction();
    run('SELECT id FROM users WHERE role = "admin" FOR UPDATE');
    run('UPDATE users SET role = ?, active = ? WHERE id = ?', [$role, $active, $u['id']]);
    if (!value('SELECT COUNT(*) FROM users WHERE role = "admin" AND active = 1')) {
        db()->rollBack();
        return ['There has to be at least one active admin.'];
    }
    if ($pass !== '') {
        run('UPDATE users SET pass_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
    }
    if ($pass !== '' || !$active) {
        run('DELETE FROM sessions WHERE user_id = ?', [$u['id']]);
    }
    audit("Changed {$u['name']}: $role, " . ($active ? 'active' : 'switched off') . ($pass !== '' ? ', new password' : ''));
    db()->commit();
    return [];
}

/** Removes an account for good. Customers and visits stay, unassigned. The database removes the person's trips and sign-ins with them. */
function deletePerson(int $id, int $myId): array
{
    if ($id === $myId) {
        return ['You cannot delete your own account. Ask another admin.'];
    }
    db()->beginTransaction();
    run('SELECT id FROM users WHERE role = "admin" FOR UPDATE');
    $u = row('SELECT id, name FROM users WHERE id = ?', [$id]);
    $others = value('SELECT COUNT(*) FROM users WHERE role = "admin" AND active = 1 AND id <> ?', [$id]);
    if (!$u || !$others) {
        db()->rollBack();
        return [$u ? 'There has to be at least one active admin.' : 'That person was not found.'];
    }
    // What they wrote and did keeps their name after the account is gone.
    run('UPDATE lead_notes SET body = CONCAT(body, ?) WHERE user_id = ?', ["\n(Written by {$u['name']})", $id]);
    run('UPDATE audit SET action = LEFT(CONCAT(action, ?), 160) WHERE user_id = ?', [" (by {$u['name']})", $id]);
    run('DELETE FROM users WHERE id = ?', [$id]);
    audit("Deleted staff member {$u['name']}");
    db()->commit();
    return [];
}

/** The signed-in person changes their own password. */
function changeOwnPassword(int $id, array $post): array
{
    $old = is_string($post['old'] ?? null) ? $post['old'] : '';
    $new = is_string($post['new'] ?? null) ? $post['new'] : '';
    if (!allow("password:$id", 8, 15)) {
        return ['Too many tries. Wait 15 minutes.'];
    }
    if (!password_verify($old, (string) value('SELECT pass_hash FROM users WHERE id = ?', [$id]))) {
        return ['The current password is not right.'];
    }
    if (passwordProblem($new)) {
        return [passwordProblem($new)];
    }
    run('UPDATE users SET pass_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $id]);
    run('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [$id, hash('sha256', sessionToken())]);
    return [];
}

/** Returns the person's id, or null. Takes the same time whether or not the name exists. */
function checkLogin(string $login, string $pass): ?int
{
    // Past 100 tries an hour from anywhere, each one is slowed down. Refusing would let a stranger lock someone out.
    if (!allow('login-all:' . hash('sha256', $login), 100, 60)) {
        sleep(2);
    }
    $u = row('SELECT id, pass_hash FROM users WHERE login = ? AND active = 1', [$login]);
    if (!isset(settings()['no_user_hash'])) {
        saveSetting('no_user_hash', password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT));
    }
    $ok = password_verify($pass, $u['pass_hash'] ?? settings()['no_user_hash'] ?? '');
    return $u && $ok ? (int) $u['id'] : null;
}
