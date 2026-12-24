#!/usr/bin/env node
// Static asset server for Night Ride.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const DEV_DIR = path.resolve(__dirname, 'dev');
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webm': 'audio/webm',
  '.m4a': 'audio/mp4',
  '.edge': 'application/octet-stream',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.edge']);

const statCache = new Map();
const STAT_CACHE_MAX = 2048;

async function getFileMeta(filePath) {
  const cached = statCache.get(filePath);
  if (cached && (Date.now() - cached.ts) < 1000) return cached;
  const st = await fsp.stat(filePath);
  if (!st.isFile()) return null;
  const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const entry = { size: st.size, mtime: st.mtime.toUTCString(), etag, ts: Date.now() };
  if (statCache.size >= STAT_CACHE_MAX) statCache.clear();
  statCache.set(filePath, entry);
  return entry;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end('Method Not Allowed');
      return;
    }

    const urlObj = new URL(req.url || '/', 'http://localhost');
    let pathname = decodeURIComponent(urlObj.pathname);
    if (pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end('{"status":"ok"}');
      return;
    }
    if (pathname === '/nightride') {
      res.writeHead(308, { Location: `/nightride/${urlObj.search}` });
      res.end();
      return;
    }
    if (pathname.startsWith('/nightride/')) {
      pathname = pathname.slice('/nightride'.length);
    }
    // Spotify needs the worker, see README.
    if (pathname.startsWith('/api/')) {
      const known = pathname === '/api/session';
      res.writeHead(known ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(known ? { configured: false, connected: false, name: null } : { error: 'not_configured' }));
      return;
    }
    if (pathname === '/' || pathname === '') pathname = '/index.html';

    const isDev = pathname.startsWith('/dev/');
    const root = isDev ? DEV_DIR : PUBLIC_DIR;
    const resolved = path.resolve(root, '.' + (isDev ? pathname.slice(4) : pathname));
    if (!resolved.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let meta;
    try {
      meta = await getFileMeta(resolved);
    } catch {
      meta = null;
    }
    if (!meta) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const isImmutableAsset = pathname.startsWith('/assets/scenes/') || pathname.startsWith('/assets/core/');
    const cacheControl = isImmutableAsset
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate';

    const headers = {
      'Content-Type': mime,
      'Cache-Control': cacheControl,
      'ETag': meta.etag,
      'Last-Modified': meta.mtime,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
    };

    if (req.headers['if-none-match'] === meta.etag) {
      res.writeHead(304, headers);
      res.end();
      return;
    }

    const range = req.headers.range;
    if (range && range.startsWith('bytes=')) {
      const [sStr, eStr] = range.slice(6).split('-');
      let start = sStr ? parseInt(sStr, 10) : 0;
      let end = eStr ? parseInt(eStr, 10) : meta.size - 1;
      if (Number.isNaN(start)) {
        start = Math.max(0, meta.size - parseInt(eStr, 10));
        end = meta.size - 1;
      }
      end = Math.min(end, meta.size - 1);
      if (start > end || start < 0 || start >= meta.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${meta.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${start}-${end}/${meta.size}`,
        'Content-Length': String(end - start + 1),
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(resolved, { start, end }).pipe(res);
      return;
    }

    const ae = String(req.headers['accept-encoding'] || '');
    const shouldCompress = COMPRESSIBLE.has(ext) && meta.size > 512 && req.method === 'GET';
    if (shouldCompress && ae.includes('br')) {
      res.writeHead(200, { ...headers, 'Content-Encoding': 'br', 'Vary': 'Accept-Encoding' });
      fs.createReadStream(resolved).pipe(zlib.createBrotliCompress({
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      })).pipe(res);
      return;
    }
    if (shouldCompress && ae.includes('gzip')) {
      res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding' });
      fs.createReadStream(resolved).pipe(zlib.createGzip({ level: 6 })).pipe(res);
      return;
    }

    res.writeHead(200, { ...headers, 'Content-Length': String(meta.size) });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(resolved).pipe(res);
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  }
});

server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

server.listen(PORT, HOST, () => {
  console.log(`Night Ride Web listening on http://${HOST}:${PORT}`);
  console.log(`Serving static assets from ${PUBLIC_DIR}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
  });
}
