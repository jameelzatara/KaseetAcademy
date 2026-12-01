/**
 * One-off: copy every graduation-project media object referenced by the app
 * from the old Replit-hosted site into Cloudflare R2 (S3-compatible).
 *
 * Run it BEFORE pointing kaseet.com at Render — it downloads through the old
 * site's public media route (which redirects to a signed object URL).
 *
 *   SOURCE_DATABASE_URL  Postgres to scan for media paths (falls back to DATABASE_URL)
 *   SOURCE_BASE_URL      optional, default https://kaseet.com
 *   SOURCE_COOKIE        optional Cookie header (e.g. an admin session) so
 *                        unpublished items that return 401 can be fetched too
 *   S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION (optional)
 *   CONCURRENCY          optional, default 4
 *
 *   pnpm --filter @workspace/scripts run migrate-media-to-r2
 *
 * Idempotent: objects already present in the bucket (HeadObject) are skipped.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import pg from "pg";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const PATH_RE = /\/api\/graduation-projects\/media\/([a-f0-9-]{36})/g;
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// Repo files that hard-code media paths (homepage constants, seeds).
const REPO_FILES = [
  "artifacts/api-server/src/lib/homeMediaPaths.json",
  "artifacts/api-server/src/lib/homeAudioSources.json",
  "artifacts/api-server/src/lib/ensureSchema.ts",
  "artifacts/kaseet-academy/src/data/home-audio-previews.json",
  "artifacts/kaseet-academy/src/data/home-images.ts",
  "artifacts/kaseet-academy/src/data/reel-covers.json",
];

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function collect(text: string, into: Set<string>) {
  for (const match of text.matchAll(PATH_RE)) into.add(match[1]!);
}

async function idsFromDatabase(url: string): Promise<Set<string>> {
  const ids = new Set<string>();
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    // Scan every text-like column in the public schema, so new columns that
    // store media paths (graduation_projects.audio_url/cover_url, voices.cover_url,
    // samples.audio_url, JSON blobs, …) are picked up automatically.
    const { rows: columns } = await client.query<{ table_name: string; column_name: string }>(`
      SELECT c.table_name, c.column_name
      FROM information_schema.columns c
      JOIN information_schema.tables t
        ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
        AND c.data_type IN ('text', 'character varying', 'json', 'jsonb', 'ARRAY')
    `);
    for (const { table_name, column_name } of columns) {
      const table = `"${table_name.replace(/"/g, '""')}"`;
      const column = `"${column_name.replace(/"/g, '""')}"`;
      const { rows } = await client.query<{ value: string }>(
        `SELECT DISTINCT ${column}::text AS value FROM ${table}
         WHERE ${column}::text LIKE '%/api/graduation-projects/media/%'`,
      );
      const before = ids.size;
      for (const row of rows) collect(row.value, ids);
      if (ids.size > before) console.log(`  ${table_name}.${column_name}: +${ids.size - before}`);
    }
  } finally {
    await client.end();
  }
  return ids;
}

async function main() {
  const databaseUrl = process.env.SOURCE_DATABASE_URL || env("DATABASE_URL");
  const baseUrl = (process.env.SOURCE_BASE_URL || "https://kaseet.com").replace(/\/$/, "");
  const cookie = process.env.SOURCE_COOKIE;
  const bucket = env("S3_BUCKET");
  const concurrency = Math.max(1, Number(process.env.CONCURRENCY) || 4);
  const s3 = new S3Client({
    endpoint: env("S3_ENDPOINT"),
    region: process.env.S3_REGION || "auto",
    credentials: { accessKeyId: env("S3_ACCESS_KEY_ID"), secretAccessKey: env("S3_SECRET_ACCESS_KEY") },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  console.log("Scanning database…");
  const ids = await idsFromDatabase(databaseUrl);
  console.log("Scanning repo constants…");
  for (const file of REPO_FILES) {
    const before = ids.size;
    try {
      collect(await readFile(resolve(repoRoot, file), "utf8"), ids);
    } catch (error) {
      console.warn(`  skip ${file}: ${(error as Error).message}`);
      continue;
    }
    if (ids.size > before) console.log(`  ${file}: +${ids.size - before}`);
  }
  console.log(`Found ${ids.size} distinct media objects.\n`);

  const summary = { copied: 0, skipped: 0, failed: [] as { id: string; reason: string }[], bytes: 0 };

  async function migrate(id: string) {
    const key = `graduation-projects/${id}`;
    try {
      await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      summary.skipped++;
      return;
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status !== 404) throw error;
    }

    const url = `${baseUrl}/api/graduation-projects/media/${id}`;
    const response = await fetch(url, {
      redirect: "follow",
      headers: cookie ? { cookie } : {},
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) {
      summary.failed.push({ id, reason: `HTTP ${response.status}` });
      console.warn(`  ✗ ${id}: HTTP ${response.status}`);
      return;
    }
    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const body = Buffer.from(await response.arrayBuffer());
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    summary.copied++;
    summary.bytes += body.length;
    console.log(`  ✓ ${id} (${contentType}, ${(body.length / 1024).toFixed(0)} KiB)`);
  }

  const queue = [...ids].sort();
  await Promise.all(Array.from({ length: concurrency }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      try {
        await migrate(id);
      } catch (error) {
        summary.failed.push({ id, reason: (error as Error).message });
        console.warn(`  ✗ ${id}: ${(error as Error).message}`);
      }
    }
  }));

  console.log("\nSummary");
  console.log(`  total:   ${ids.size}`);
  console.log(`  copied:  ${summary.copied} (${(summary.bytes / 1024 / 1024).toFixed(1)} MiB)`);
  console.log(`  skipped: ${summary.skipped} (already in bucket)`);
  console.log(`  failed:  ${summary.failed.length}`);
  for (const { id, reason } of summary.failed) console.log(`    ${id}  ${reason}`);
  if (summary.failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
