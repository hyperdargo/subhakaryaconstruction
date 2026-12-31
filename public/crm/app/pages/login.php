<?php
declare(strict_types=1);
if (user()) {
    redirect('home');
}
$bad = [];
if ($isPost) {
    $login = mb_strtolower(field($_POST, 'login'));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== strtok($_SERVER['HTTP_HOST'] ?? '', ':')) {
        $bad = ['Open the sign-in page again and retry.'];
    } elseif (!allow('login-ip:' . ip(), 30, 15) || !allow('login:' . hash('sha256', $login . ip()), 8, 15)) {
        http_response_code(429);
        $bad = ['Too many tries. Wait 15 minutes, then try again.'];
    } elseif ($id = checkLogin($login, is_string($_POST['password'] ?? null) ? $_POST['password'] : '')) {
        signIn($id);
        if (value('SELECT role FROM users WHERE id = ?', [$id]) === 'engineer') {
            header('Location: /crm/track/');
            exit;
        }
        redirect('home');
    } else {
        $bad = ['That name and password do not match.'];
    }
}
plainTop('Sign in');
problems($bad); ?>
<form method="post" class="stack" action="/crm/?p=login">
<?php input('Email or username', 'login', field($_POST, 'login'), 'required autocomplete="username" autocapitalize="none"');
input('Password', 'password', '', 'type="password" required autocomplete="current-password"'); ?>
<button class="btn">Sign in</button></form>
<p class="quiet">Forgot it? An admin can set a new one under Staff.</p>
<div id="install" hidden><button class="btn line" type="button">Install the staff app</button><p class="quiet"></p></div>
<script type="module" src="/crm/assets/install.js"></script>
<?php plainBottom();
