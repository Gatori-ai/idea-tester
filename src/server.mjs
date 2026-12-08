// The local page: every tested idea with its verdict, its five marks and its 7-day test.
// Listens on 127.0.0.1 only.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { REPO, DEMO, FILE, home, listIdeas, listDemos } from './store.mjs';
import { checkFile } from './check.mjs';

export const PORT = 4757;
const NAME = 'idea-tester';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

const summary = (i) => {
  const c = checkFile(i.file);
  return { ...i, file: undefined, folder: path.relative(REPO, i.file), ok: c.ok, errors: c.errors.length, warnings: c.warnings.length };
};

export function createServer() {
  return http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/api/ping') return send(res, 200, { name: NAME, repo: REPO, home: home() });
      if (url.pathname === '/api/ideas') return send(res, 200, { ideas: listIdeas().map(summary), demos: listDemos().map(summary), home: home() });
      if (url.pathname === '/api/idea') {
        const name = url.searchParams.get('name') || '';
        const root = url.searchParams.get('kind') === 'demo' ? DEMO : home();
        const file = path.join(root, `${name}.md`);
        if (!FILE.test(`${name}.md`) || !fs.existsSync(file)) return send(res, 404, { error: 'No such idea.' });
        return send(res, 200, { text: fs.readFileSync(file, 'utf8'), check: checkFile(file) });
      }
      const files = { '/': 'index.html', '/ink.css': 'ink.css' };
      if (files[url.pathname]) return send(res, 200, fs.readFileSync(path.join(REPO, 'web', files[url.pathname])), TYPES[path.extname(files[url.pathname])]);
      if (url.pathname === '/assets/gatori-enso.png') return send(res, 200, fs.readFileSync(path.join(REPO, 'assets', 'gatori-enso.png')), TYPES['.png']);
      return send(res, 404, { error: 'Not found.' });
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  });
}

export function listen(port = PORT) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

// 'same' (this folder's server), 'other' (anything else, including another copy), or false.
export async function running(port = PORT) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(1500) });
    const j = r.ok ? await r.json().catch(() => ({})) : {};
    return j.name === NAME && j.repo === REPO && j.home === home() ? 'same' : 'other';
  } catch {
    return false;
  }
}
