import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

const port = Number(process.env.PORT || 8000);

createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (p.startsWith('..')) p = '/';
    if (p === '/') p = '/index.html';
    const file = join(root, p);
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
}).listen(port, () => {
  console.log(`ring of fire -> http://localhost:${port}`);
  console.log('  ?auto=1   watch the auto player play the game');
  console.log('  ?seed=42  seed the RNG (reproducible runs)');
});