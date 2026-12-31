<?php
declare(strict_types=1);

/** Cloudflare's own servers, from cloudflare.com/ips (checked 24 Dec 2026). */
const CLOUDFLARE = [
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
    '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
    '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

function inRange(string $ip, string $range): bool
{
    [$net, $bits] = explode('/', $range);
    $a = (string) @inet_pton($ip);
    $b = (string) inet_pton($net);
    if (strlen($a) !== strlen($b)) {
        return false;
    }
    $whole = intdiv((int) $bits, 8);
    $rest = (int) $bits % 8;
    if (substr($a, 0, $whole) !== substr($b, 0, $whole)) {
        return false;
    }
    return $rest === 0 || (ord($a[$whole]) >> (8 - $rest)) === (ord($b[$whole]) >> (8 - $rest));
}

/** The visitor's address. The header is believed only when Cloudflare itself is calling, since anyone can send one. */
function visitorIp(array $server): string
{
    $caller = (string) ($server['REMOTE_ADDR'] ?? '');
    $claimed = (string) ($server['HTTP_CF_CONNECTING_IP'] ?? '');
    if (filter_var($claimed, FILTER_VALIDATE_IP) === false) {
        return $caller;
    }
    foreach (CLOUDFLARE as $range) {
        if (inRange($caller, $range)) {
            return $claimed;
        }
    }
    return $caller;
}
