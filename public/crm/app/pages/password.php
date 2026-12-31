<?php
declare(strict_types=1);
if ($isPost && !($bad = changeOwnPassword((int) $me['id'], $_POST))) {
    redirect('password', ['ok' => 'password']);
}
top('Change password', '');
problems($bad); ?>
<form method="post" class="stack"><?php token();
input('Current password', 'old', '', 'type="password" required autocomplete="current-password"');
input('New password', 'new', '', 'type="password" required minlength="10" autocomplete="new-password"', '10 characters or more.'); ?>
<button class="btn">Change it</button></form>
<?php bottom();
