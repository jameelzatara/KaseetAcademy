import { pool } from "@workspace/db";
import { voiceMediaMetadata } from "./voiceBankMedia";

let pending: Promise<void> | undefined;
let imported = false;
/**
 * One-time DATA import from real existing uploads. No schema changes, demo rows,
 * overwrites or deletions. The ledger prevents re-importing an explicitly deleted voice.
 * Each deployment imports its own legacy uploads; development data never overwrites prod.
 */
export function ensureVoiceBankImport(): Promise<void> {
  if (imported) return Promise.resolve();
  if (!pending) pending = importProjects().then(() => { imported = true; }).finally(() => { pending = undefined; });
  return pending;
}

async function importProjects() {
  const { rows } = await pool.query(`SELECT p.* FROM graduation_projects p
    LEFT JOIN voice_legacy_imports i ON i.project_id=p.id WHERE i.project_id IS NULL ORDER BY p.id`);
  for (const p of rows) {
    const { duration } = await voiceMediaMetadata(p.audio_url, "audio");
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const claim = await db.query("INSERT INTO voice_legacy_imports(project_id) VALUES($1) ON CONFLICT DO NOTHING RETURNING project_id", [p.id]);
      if (claim.rowCount) {
        const voice = await db.query(`INSERT INTO voices(name,type,cover_url,added,published)
          VALUES($1,$2,$3,$4,$5) RETURNING id`,
        [p.student_name, p.category ?? "", p.cover_url ?? "", p.created_at, p.published]);
        await db.query(`INSERT INTO samples(voice_id,category,title,duration,audio_url,sort_order)
          VALUES($1,$2,$3,$4,$5,0)`,
        [voice.rows[0].id, p.category ?? "", p.title, duration, p.audio_url]);
      }
      await db.query("COMMIT");
    } catch (error) { await db.query("ROLLBACK"); throw error; }
    finally { db.release(); }
  }
}
