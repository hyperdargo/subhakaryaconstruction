import { readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, '../../dist');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

/** The same policy visitors get, minus the HTTPS upgrade that a local server cannot honour. */
const csp = (/Content-Security-Policy "([^"]+)"/.exec(readFileSync(join(ROOT, '.htaccess'), 'utf8'))?.[1] ?? '').replace('; upgrade-insecure-requests', '');

export function serve(): Promise<{ url: string; server: Server }> {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^([/\\])+/, '');
    const wanted = join(ROOT, path);
    const file = await stat(wanted).then((s) => (s.isDirectory() ? join(wanted, 'index.html') : wanted), () => '');
    const body = file && file.startsWith(ROOT) ? await readFile(file).catch(() => null) : null;
    res.writeHead(body ? 200 : 404, { 'Content-Type': TYPES[extname(body ? file : '.html')] ?? 'application/octet-stream', 'Content-Security-Policy': csp });
    res.end(body ?? (await readFile(join(ROOT, '404.html'))));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => {
    const a = server.address();
    ok({ url: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}`, server });
  }));
}
