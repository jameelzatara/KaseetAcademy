import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createProjectUpload } from '../artifacts/api-server/src/lib/projectStorage';

const components = ['HeroSection', 'CoursesSection', 'TracksSection', 'ConsultationSection', 'StatsBar', 'SiteFooter'];
const sources = new Set<string>();
for (const name of components) {
  const code = await readFile(`artifacts/kaseet-academy/src/components/${name}.tsx`, 'utf8');
  for (const match of code.matchAll(/@assets\/([^'"]+)/g)) sources.add(match[1]);
}
await mkdir('/tmp/home-images', { recursive: true });
const imports: string[] = [];
const entries: string[] = [];
const report: object[] = [];
for (const [i, source] of [...sources].entries()) {
  const input = `attached_assets/${source}`;
  const metadata = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_entries','stream=width,height','-of','json',input], { encoding:'utf8' }));
  const { width, height } = metadata.streams[0];
  const variants: { url: string; width: number; bytes: number }[] = [];
  for (const size of [...new Set([Math.min(600,width), Math.min(1200,width)])]) {
    const out = `/tmp/home-images/${i}-${size}.webp`;
    execFileSync('ffmpeg', ['-v','error','-y','-i',input,'-vf',`scale=${size}:-1`,'-frames:v','1','-c:v','libwebp','-quality','76',out]);
    const bytes = await readFile(out);
    const { uploadUrl, objectPath } = await createProjectUpload();
    const response = await fetch(uploadUrl, { method:'PUT', headers:{'Content-Type':'image/webp'}, body:bytes, signal:AbortSignal.timeout(45000) });
    if (!response.ok) throw new Error(`Upload ${response.status}`);
    variants.push({url:objectPath,width:size,bytes:bytes.length});
  }
  imports.push(`import image${i} from ${JSON.stringify(`@assets/${source}`)};`);
  entries.push(`[image${i}]: ${JSON.stringify({width,height,src:variants.at(-1)!.url,srcSet:variants.map(v=>`${v.url} ${v.width}w`).join(', ')})}`);
  report.push({source,before:(await stat(input)).size,width,height,variants});
  console.log(source, (await stat(input)).size, '=>', variants.map(v=>`${v.width}px:${v.bytes}`).join(', '));
}
await writeFile('artifacts/kaseet-academy/src/data/home-images.ts', `${imports.join('\n')}\nexport const homeImages: Record<string, {src:string;srcSet:string;width:number;height:number}> = {\n${entries.join(',\n')}\n};\n`);
await writeFile('/tmp/home-images-report.json', JSON.stringify(report,null,2));
