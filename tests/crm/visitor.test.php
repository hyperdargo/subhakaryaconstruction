<?php
// Run: php tests/crm/visitor.test.php
require __DIR__ . '/../../public/crm/app/visitor.php';
$cases = [
    'through Cloudflare' => ['172.70.1.9', '103.10.28.5', '103.10.28.5'],
    'through Cloudflare, IPv6' => ['2606:4700:10::1', '2400:1a00::7', '2400:1a00::7'],
    'IPv6 range edge, inside' => ['2a06:98c7::1', '1.2.3.4', '1.2.3.4'],
    'IPv6 range edge, outside' => ['2a06:98c8::1', '1.2.3.4', '2a06:98c8::1'],
    'IPv4 range edge, outside' => ['172.72.0.1', '1.2.3.4', '172.72.0.1'],
    'header forged on a direct call' => ['45.64.1.1', '1.2.3.4', '45.64.1.1'],
    'nonsense header' => ['172.70.1.9', 'x; drop', '172.70.1.9'],
    'no header' => ['45.64.1.1', null, '45.64.1.1'],
];
$bad = 0;
foreach ($cases as $name => [$caller, $header, $want]) {
    $got = visitorIp(['REMOTE_ADDR' => $caller, 'HTTP_CF_CONNECTING_IP' => $header]);
    echo $got === $want ? "ok   $name\n" : "FAIL $name: $got\n";
    $bad += $got === $want ? 0 : 1;
}
exit($bad ? 1 : 0);
