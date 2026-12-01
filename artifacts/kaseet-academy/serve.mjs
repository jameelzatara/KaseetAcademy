import express from 'express';
import compression from 'compression';
import { existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./dist/public/', import.meta.url));
const app = express();
app.disable('x-powered-by');
app.use(compression());
const immutable = p => /\/assets\/[^/]+-[\w-]{8,}\.[\w.]+$/.test(p);
const cache = (res, file) => res.setHeader('Cache-Control',
  extname(file) === '.html' ? 'no-cache'
    : immutable(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');

// Precompressed text avoids spending CPU compressing the same bundles per request.
app.use((req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method)) return next();
  let file;
  try { file = resolve(root, '.' + decodeURIComponent(req.path)); } catch { return res.sendStatus(400); }
  if (!file.startsWith(resolve(root) + sep) || !/\.(js|css|svg|json|html|xml|txt)$/.test(file)) return next();
  res.vary('Accept-Encoding');
  const encoding = req.acceptsEncodings('br', 'gzip', 'identity');
  const compressed = file + (encoding === 'br' ? '.br' : encoding === 'gzip' ? '.gz' : '');
  if (compressed === file || !existsSync(compressed)) return next();
  cache(res, file);
  res.type(extname(file)).setHeader('Content-Encoding', encoding);
  res.sendFile(compressed, { cacheControl: false }, err => { if (err) next(err); });
});
app.use(express.static(root, { setHeaders: cache }));
app.get('/{*path}', (req, res, next) => {
  // Missing chunks must fail, not return an HTML SPA shell.
  if (extname(req.path)) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(resolve(root, 'index.html'), { cacheControl: false }, err => { if (err) next(err); });
});
app.listen(Number(process.env.PORT || 20331), '0.0.0.0');
