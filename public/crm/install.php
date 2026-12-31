<?php
declare(strict_types=1);
require __DIR__ . '/app/core.php';
require __DIR__ . '/app/ui.php';

/** Runs once, right after the upload: connects the database and creates the first admin. */
const SETUP_CODE = APP . '/setup-code.php';
if (is_file(CONFIG)) {
    redirect('login');
}

function install(array $post): array
{
    $code = is_file(SETUP_CODE) ? (string) require SETUP_CODE : '';
    if ($code === '' || !hash_equals($code, field($post, 'code', 40))) {
        sleep(1);
        return ['The setup code does not match the one in crm/app/setup-code.php.'];
    }
    $name = field($post, 'name');
    $login = mb_strtolower(field($post, 'login'));
    $pass = is_string($post['password'] ?? null) ? $post['password'] : '';
    $bad = array_filter([mb_strlen($name) < 2 ? 'Enter your name.' : '', loginProblem($login), passwordProblem($pass)]);
    if ($bad) {
        return $bad;
    }
    $c = ['host' => field($post, 'host') ?: 'localhost', 'port' => (int) (field($post, 'port', 5) ?: 3306), 'name' => field($post, 'db'), 'user' => field($post, 'dbuser'), 'pass' => is_string($post['dbpass'] ?? null) ? $post['dbpass'] : ''];
    if (!preg_match('/^[\w.\-]+$/', $c['host']) || !preg_match('/^[\w\-]+$/', $c['name'])) {
        return ['Check the database host and name.'];
    }
    try {
        $db = connect($c);
        foreach (require APP . '/schema.php' as $sql) {
            $db->exec($sql);
        }
        if (!$db->query('SELECT COUNT(*) FROM users WHERE role = "admin" AND active = 1')->fetchColumn()) {
            $db->prepare('INSERT INTO users (name, login, role, pass_hash, created_at) VALUES (?, ?, "admin", ?, ?)')->execute([$name, $login, password_hash($pass, PASSWORD_DEFAULT), now()]);
        }
    } catch (PDOException $e) {
        error_log('CRM install: ' . $e->getMessage());
        return ['The database refused the connection. Check its name, user and password in cPanel, and that the user has ALL PRIVILEGES on it.'];
    }
    if (file_put_contents(CONFIG, "<?php\nreturn " . var_export($c, true) . ";\n", LOCK_EX) === false) {
        return ['The app folder is not writable. Set crm/app to 755 in the cPanel File Manager.'];
    }
    @chmod(CONFIG, 0600);
    @unlink(SETUP_CODE);
    redirect('login', ['ok' => 'installed']);
}

$bad = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' ? install($_POST) : [];
plainTop('Set up the CRM');
problems($bad); ?>
<p>This runs once. You need the database you created in cPanel under <b>MySQL Databases</b>, and the code from the file <b>crm/app/setup-code.php</b>.</p>
<form method="post" class="stack">
<?php input('Setup code', 'code', '', 'required autocomplete="off"'); ?>
<h2>Database</h2>
<?php input('Database name', 'db', field($_POST, 'db'), 'required');
input('Database user', 'dbuser', field($_POST, 'dbuser'), 'required autocomplete="off"');
input('Database password', 'dbpass', '', 'type="password" autocomplete="off"');
input('Host', 'host', field($_POST, 'host') ?: 'localhost');
input('Port', 'port', field($_POST, 'port', 5) ?: '3306', 'inputmode="numeric"'); ?>
<h2>First admin</h2>
<?php input('Your name', 'name', field($_POST, 'name'), 'required autocomplete="name"');
input('Email or username to sign in with', 'login', field($_POST, 'login'), 'required autocomplete="username"');
input('Password (10 characters or more)', 'password', '', 'type="password" required minlength="10" autocomplete="new-password"'); ?>
<button class="btn">Set up</button>
</form>
<?php plainBottom();
