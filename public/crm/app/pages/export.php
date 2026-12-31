<?php
declare(strict_types=1);
/** A cell that starts with = + - @ would run as a formula in Excel, so it gets a leading apostrophe. */
$safe = static fn (mixed $v): string => preg_match('/^[=+\-@\t\r]/', (string) $v) ? "'" . $v : (string) $v;
audit('Downloaded the customer list');
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="customers-' . today() . '.csv"');
header('Cache-Control: no-store');
$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF");
fputcsv($out, ['Name', 'Phone', 'Email', 'Area', 'Work', 'Stage', 'Value (NPR)', 'Follow up', 'Source', 'Handled by', 'Added', 'Message'], ',', '"', '');
foreach (run('SELECT l.*, u.name AS owner FROM leads l LEFT JOIN users u ON u.id = l.owner_id ORDER BY l.id') as $l) {
    fputcsv($out, array_map($safe, [$l['name'], $l['phone'], $l['email'], $l['area'], $l['work'], $l['stage'], $l['value_npr'], $l['follow_up'], $l['source'], $l['owner'], local($l['created_at'], 'Y-m-d H:i'), $l['message']]), ',', '"', '');
}
