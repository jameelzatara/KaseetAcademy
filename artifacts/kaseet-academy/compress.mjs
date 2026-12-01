import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
const root = new URL('./dist/public/', import.meta.url);
async function compress(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { await compress(path); continue; }
    if (!/\.(html|js|css|json|svg|xml|txt)$/.test(entry.name)) continue;
    const bytes = await readFile(path);
    if (bytes.length < 1024) continue;
    if (entry.name.endsWith('.css') && /data:(?:image|font|application\/(?:font|x-font))[^)]*base64/i.test(bytes.toString())) {
      throw new Error(`Embedded font/image found in ${path}`);
    }
    await writeFile(path + '.gz', gzipSync(bytes, { level: 9 }));
    await writeFile(path + '.br', brotliCompressSync(bytes, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
    }));
  }
}
await compress((await import('node:url')).fileURLToPath(root));
console.log('Prepared gzip and Brotli static assets.');
