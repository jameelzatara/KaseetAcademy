// Homepage derivatives only: originals and voice-bank/admin records are untouched.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createProjectUpload } from '../artifacts/api-server/src/lib/projectStorage';

const dir = '/tmp/kaseet-home-media';
await mkdir(dir, { recursive: true });
const payload = JSON.parse(await readFile('/tmp/home-voices.json', 'utf8'));
const manifestPath = 'artifacts/kaseet-academy/src/data/home-audio-previews.json';
const previews: Record<string, { url: string; duration: number }> = JSON.parse(await readFile(manifestPath, 'utf8'));
const report: object[] = [];
for (const voice of payload.voices) {
  for (const sample of voice.samples) {
    if (previews[sample.audioUrl]) continue;
    const response = await fetch(`https://kaseet.com${sample.audioUrl}`, { signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw new Error(`Sample ${sample.id}: HTTP ${response.status}`);
    const input = `${dir}/${sample.id}.input`;
    const output = `${dir}/${sample.id}.mp3`;
    await writeFile(input, Buffer.from(await response.arrayBuffer()));
    execFileSync('ffmpeg', ['-v','error','-y','-i',input,'-t','45','-vn','-map_metadata','-1','-ac','1','-ar','44100','-codec:a','libmp3lame','-b:a','96k',output]);
    const bytes = await readFile(output);
    const { uploadUrl, objectPath } = await createProjectUpload();
    const uploaded = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'audio/mpeg' }, body: bytes, signal: AbortSignal.timeout(45000) });
    if (!uploaded.ok) throw new Error(`Upload failed: ${uploaded.status}`);
    previews[sample.audioUrl] = { url: objectPath, duration: Math.min(45, sample.duration) };
    report.push({ sample: sample.id, before: (await stat(input)).size, after: bytes.length, duration: Math.min(45, sample.duration) });
    // Keep a valid, resumable manifest if conversion is interrupted.
    await writeFile(manifestPath, JSON.stringify(previews, null, 2));
    await writeFile('/tmp/home-audio-report.json', JSON.stringify(report, null, 2));
    console.log(`Converted sample ${sample.id}: ${bytes.length} bytes`);
  }
}
await writeFile('artifacts/kaseet-academy/src/data/home-audio-previews.json', JSON.stringify(previews, null, 2));
await writeFile('/tmp/home-audio-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
