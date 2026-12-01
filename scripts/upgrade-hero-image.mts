import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createProjectUpload } from '../artifacts/api-server/src/lib/projectStorage';

// Generate from the original, not an already compressed WebP.
await mkdir('/tmp/hero-quality', { recursive: true });
const variants: { src: string; width: number }[] = [];
for (const width of [1280, 1920, 2560]) {
  const output = `/tmp/hero-quality/hero-${width}.webp`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'attached_assets/hero-bg-clean-screen.jpg',
    '-vf', `scale=${width}:-1:flags=lanczos`, '-frames:v', '1', '-c:v', 'libwebp',
    '-quality', '88', '-compression_level', '6', output]);
  const bytes = await readFile(output);
  const { uploadUrl, objectPath } = await createProjectUpload();
  const response = await fetch(uploadUrl, {
    method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: bytes,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
  variants.push({ src: objectPath, width });
  console.log(`${width}px: ${Math.round(bytes.length / 1024)} KB`);
}
const path = 'artifacts/kaseet-academy/src/data/home-images.ts';
const source = await readFile(path, 'utf8');
const entry = {
  width: 4267, height: 3376, src: variants[1].src,
  srcSet: variants.map(v => `${v.src} ${v.width}w`).join(', '),
};
if (!source.includes('[image0]:')) throw new Error('Hero mapping missing');
await writeFile(path, source.replace(/\[image0\]: .*?,\n/, `[image0]: ${JSON.stringify(entry)},\n`));
