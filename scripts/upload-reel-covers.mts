import { readFile, writeFile } from 'node:fs/promises';
import { createProjectUpload } from '../artifacts/api-server/src/lib/projectStorage';

const report = JSON.parse(await readFile('/tmp/reel-covers/report.json', 'utf8'));
if (report.some((r: any) => r.error)) throw new Error('Missing authentic reel covers');
const manifest: Record<string, { src: string; bytes: number }> = {};
const publicPaths = new Set<string>(JSON.parse(await readFile('artifacts/api-server/src/lib/homeMediaPaths.json', 'utf8')));
for (const reel of report) {
  const bytes = await readFile(`/tmp/reel-covers/${reel.code}.webp`);
  if (bytes.length > 40000) throw new Error(`Oversized cover: ${reel.code}`);
  const { uploadUrl, objectPath } = await createProjectUpload();
  const result = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: bytes, signal: AbortSignal.timeout(45000) });
  if (!result.ok) throw new Error(`Cover upload failed: ${result.status}`);
  manifest[reel.code] = { src: objectPath, bytes: bytes.length };
  publicPaths.add(objectPath);
}
await writeFile('artifacts/kaseet-academy/src/data/reel-covers.json', JSON.stringify(manifest, null, 2));
await writeFile('artifacts/api-server/src/lib/homeMediaPaths.json', JSON.stringify([...publicPaths].sort(), null, 2));
console.log(`Uploaded ${report.length} authentic WebP covers, all below 40KB.`);
