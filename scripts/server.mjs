import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { createApi } from './api.mjs';
import { createRoomsApi } from './rooms.mjs';

const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.map':'application/json' };

export function serve(root, port) {
  const handleApi = createApi();
  const handleRooms = createRoomsApi();
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
      if (await handleRooms(req, res, pathname)) return;
      if (await handleApi(req, res, pathname)) return;
      const filename = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
      if (filename !== root && !filename.startsWith(root + sep)) { res.writeHead(403).end(); return; }
      const info = await stat(filename);
      if (!info.isFile()) { res.writeHead(404).end(); return; }
      const contents = await readFile(filename);
      res.writeHead(200, { 'Content-Type':types[extname(filename)] || 'application/octet-stream', 'Cache-Control':'no-store' });
      res.end(contents);
    } catch { res.writeHead(404).end('Not found'); }
  });
  server.listen(port, '127.0.0.1', () => console.log(`SYNC running at http://127.0.0.1:${port}`));
  return server;
}
