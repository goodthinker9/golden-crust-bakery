#!/usr/bin/env node
/**
 * Static server for the production build.
 *
 * `vite preview` is not used for Lighthouse because a local editor extension
 * injects a large dev-only script into every page it serves, which changes the
 * very metrics the audit measures. This server serves client/dist exactly as a
 * static host would: files from disk, index.html for unknown routes (SPA), and
 * /api proxied to the local API server.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { request as httpRequest } from 'node:http';
import { gzipSync } from 'node:zlib';

const PORT = Number(process.env.PREVIEW_PORT ?? 4173);
const HOST = '127.0.0.1';
const ROOT = join(process.cwd(), 'client', 'dist');
const API_TARGET = { host: '127.0.0.1', port: 4000 };

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function proxyApi(req, res) {
  const upstream = httpRequest(
    { ...API_TARGET, path: req.url, method: req.method, headers: req.headers },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    }
  );
  upstream.on('error', () => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'API unavailable' }));
  });
  req.pipe(upstream);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${HOST}:${PORT}`);

  if (url.pathname.startsWith('/api')) return proxyApi(req, res);

  const safePath = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  const filePath = join(ROOT, safePath);

  try {
    const info = await stat(filePath);
    if (info.isDirectory()) throw new Error('directory');
    const body = await readFile(filePath);
    const type = TYPES[extname(filePath)] ?? 'application/octet-stream';
    const isText = /^(text\/|application\/(javascript|json)|image\/svg)/.test(type);
    const acceptsGzip = (req.headers['accept-encoding'] ?? '').includes('gzip');
    const payload = isText && acceptsGzip ? gzipSync(body) : body;
    res.writeHead(200, {
      'content-type': type,
      'cache-control': 'public, max-age=31536000, immutable',
      ...(payload === body ? {} : { 'content-encoding': 'gzip', vary: 'Accept-Encoding' }),
    });
    res.end(payload);
    return;
  } catch {
    // SPA fallback
  }

  try {
    const html = await readFile(join(ROOT, 'index.html'));
    res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' });
    res.end(html);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Build not found. Run: npm run build --workspace=client');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Local: http://${HOST}:${PORT}/`);
});
