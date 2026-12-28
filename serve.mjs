/* Tiny static server for local preview: `node serve.mjs` → http://localhost:3000 */
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import guestbookMiddleware from './middleware.js';
import { join, extname, normalize } from 'path';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 3000);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json',
  '.pdf': 'application/pdf'
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    const rewrite = guestbookMiddleware({ url: url.href });
    const destination = rewrite?.headers.get('x-middleware-rewrite');
    const guestbook = rewrite?.headers.has('x-robots-tag');
    if (guestbook && !destination && rewrite.status === 200) { // /<slug>/data.json
      res.writeHead(200, Object.fromEntries(rewrite.headers));
      res.end(await rewrite.text());
      return;
    }
    if (guestbook || /^\/guestbook(?:\/|$)/i.test(path)) {
      if (!guestbook || !destination) throw new Error('not found');
      path = new URL(destination).pathname;
    }
    if (path.endsWith('/')) path += 'index.html';
    path = path.replace(/^\/es\/assets\//, '/assets/'); // mirrors the rewrite in vercel.json
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) throw new Error('forbidden');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': guestbook ? 'private, no-store' : 'no-store',
      ...(guestbook && {
        'X-Robots-Tag': rewrite.headers.get('x-robots-tag'),
        'Referrer-Policy': rewrite.headers.get('referrer-policy'),
      }),
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(PORT, () => console.log(`Serving ${ROOT} at http://localhost:${PORT}`));
