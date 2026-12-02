import { Router } from "express";
import { z } from "zod";
import { pool } from "@workspace/db";
import { requireProjectEditor } from "../middlewares/adminAuth.js";
import { createProjectUpload, mediaId, signProjectObject, signPublicProjectObject, validMedia, verifyProjectMedia } from "../lib/projectStorage.js";
import { logger } from "../lib/logger.js";
import { projectInput as input } from "../lib/projectInput.js";
import { requireVoiceEditor } from "../lib/voiceBankAuth";
import homeMediaPaths from "../lib/homeMediaPaths.json";
import homeAudioSourceData from "../lib/homeAudioSources.json";

// Only generated homepage derivatives are public without a voice-bank record.
// Original/unpublished uploads still pass through the existing authorization.
const publicHomeMedia = new Set(homeMediaPaths);
const homeAudioSources: Record<string, string> = homeAudioSourceData;

const router = Router();
const fields = `id,title,student_name AS "studentName",category,description,audio_url AS "audioUrl",
  cover_url AS "coverUrl",published,created_at AS "createdAt",
  segments,duration_seconds AS "durationSeconds",accent`;

router.get("/graduation-projects", async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${fields} FROM graduation_projects WHERE published ORDER BY created_at DESC,id DESC`);
  res.setHeader("Cache-Control", "no-store");
  res.json({ projects: rows });
});

router.get("/graduation-projects/media/:id", async (req, res) => {
  const path = `/api/graduation-projects/media/${req.params.id}`;
  const id = mediaId(path);
  if (!id) { res.sendStatus(404); return; }
  // Public media: stable signed URL + a cacheable redirect, so browsers reuse
  // files across page views instead of re-downloading them every time.
  const redirectPublic = async () => {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.redirect(await signPublicProjectObject(id));
  };
  if (publicHomeMedia.has(path) && !homeAudioSources[path]) {
    await redirectPublic();
    return;
  }
  const { rows } = await pool.query(
     `SELECT id FROM graduation_projects WHERE published AND (audio_url=$1 OR cover_url=$1)
      UNION ALL SELECT v.id FROM voices v WHERE v.published AND
      (v.cover_url=$1 OR EXISTS(SELECT 1 FROM samples s WHERE s.voice_id=v.id AND s.audio_url=$1)) LIMIT 1`, [homeAudioSources[path] ?? path],
  );
  if (rows.length) {
    await redirectPublic();
    return;
  }
  // Unpublished/original uploads: editors only, never cached.
  let allowed = false;
  await requireVoiceEditor(req, res, () => { allowed = true; });
  if (!allowed) return;
  res.setHeader("Cache-Control", "no-store");
  res.redirect(await signProjectObject(id, "GET"));
});

router.use("/admin/graduation-projects", requireProjectEditor);
router.get("/admin/graduation-projects", async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${fields} FROM graduation_projects ORDER BY created_at DESC,id DESC`);
  res.setHeader("Cache-Control", "no-store");
  res.json({ projects: rows });
});
router.post("/admin/graduation-projects/upload-url", async (req, res) => {
  const parsed = z.object({ name: z.string().min(1).max(255), contentType: z.string(), size: z.number().int().positive() }).safeParse(req.body);
  if (!parsed.success || !validMedia(parsed.data.contentType, parsed.data.size, parsed.data.contentType.startsWith("audio/"))) {
    res.status(400).json({ error: "اختر ملفاً صوتياً حتى 100MB أو صورة JPG/PNG/WebP حتى 10MB" }); return;
  }
  res.json(await createProjectUpload());
});
router.post("/admin/graduation-projects", save);
router.patch("/admin/graduation-projects/:id", save);
async function save(req: import("express").Request, res: import("express").Response) {
  let body = req.body;
  if (req.params.id) {
    if (!/^\d+$/.test(String(req.params.id))) { res.sendStatus(400); return; }
    const { rows } = await pool.query(`SELECT ${fields} FROM graduation_projects WHERE id=$1`, [Number(req.params.id)]);
    if (!rows.length) { res.status(404).json({ error: "المشروع غير موجود" }); return; }
    body = { ...rows[0], ...req.body };
  }
  const parsed = input.safeParse(body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues.find(i => i.code === "custom")?.message ?? "تحقق من بيانات المشروع والمدة والمقاطع" }); return; }
  const p = parsed.data;
  try {
    if (!await verifyProjectMedia(p.audioUrl, true) || (p.coverUrl && !await verifyProjectMedia(p.coverUrl, false))) {
      res.status(400).json({ error: "الملف غير مكتمل أو غير صالح. ارفع الملف مجدداً" }); return;
    }
    const values: unknown[] = [p.title,p.studentName,p.category,p.description,p.audioUrl,p.coverUrl,p.published,
      JSON.stringify(p.segments),p.durationSeconds,p.accent];
    if (req.params.id) {
      if (!/^\d+$/.test(String(req.params.id))) { res.sendStatus(400); return; }
      values.push(Number(req.params.id));
      const { rows } = await pool.query(`UPDATE graduation_projects SET title=$1,student_name=$2,category=$3,
        description=$4,audio_url=$5,cover_url=$6,published=$7,segments=$8::jsonb,duration_seconds=$9,accent=$10,
        updated_at=NOW() WHERE id=$11 RETURNING ${fields}`, values);
      if (!rows.length) { res.status(404).json({ error: "المشروع غير موجود" }); return; }
      res.json(rows[0]);
    } else {
      const { rows } = await pool.query(`INSERT INTO graduation_projects(title,student_name,category,description,audio_url,cover_url,published,segments,duration_seconds,accent)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10) RETURNING ${fields}`, values);
      res.status(201).json(rows[0]);
    }
  } catch (err) {
    logger.error({ err }, "Project save failed");
    res.status(500).json({ error: "تعذر حفظ المشروع. حاول مجدداً" });
  }
}
router.delete("/admin/graduation-projects/:id", async (req, res) => {
  if (!/^\d+$/.test(String(req.params.id))) { res.sendStatus(400); return; }
  const result = await pool.query("DELETE FROM graduation_projects WHERE id=$1", [Number(req.params.id)]);
  if (!result.rowCount) { res.status(404).json({ error: "المشروع غير موجود" }); return; }
  res.json({ ok: true });
});

export default router;
