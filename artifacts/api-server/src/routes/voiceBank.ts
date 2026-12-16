import { Router } from "express";
import { clientIp } from "../lib/clientIp.js";
import { z } from "zod";
import { pool } from "@workspace/db";
import { createProjectUpload, validMedia } from "../lib/projectStorage";
import { voiceInput } from "../lib/voiceBankInput";
import { requireVoiceEditor, voiceEngineerLogin } from "../lib/voiceBankAuth";
import { voiceMediaMetadata } from "../lib/voiceBankMedia";
import { voiceDownload } from "../lib/voiceDownload";
import { ensureVoiceBankImport } from "../lib/voiceBankImport";
import { logger } from "../lib/logger";
import { ensureVoiceHomeDefaults } from "../lib/voiceHomeDefaults";

const router = Router();
const select = `SELECT v.id,v.name,v.gender,v.age,v.dialect,v.type,v.tones,
  v.cover_url AS "coverUrl",v.featured,v.added,v.published,v.revision,
  v.title,v.course,v.home_visible AS "homeVisible",v.home_order AS "homeOrder",v.play_count AS "playCount",
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',s.id,'category',s.category,
    'title',s.title,'duration',s.duration,'audioUrl',s.audio_url,'sortOrder',s.sort_order)
    ORDER BY s.sort_order,s.id) FROM samples s WHERE s.voice_id=v.id),'[]'::jsonb) AS samples
  FROM voices v`;
const order = ` ORDER BY featured DESC,(added >= NOW()-INTERVAL '30 days') DESC,added DESC,id DESC`;
router.post("/admin/voices/login", voiceEngineerLogin);
router.post("/admin/voices/logout", (req, res) => {
  req.session.destroy(error => error ? res.status(500).json({error:"تعذّر تسجيل الخروج"}) : res.json({ok:true}));
});
router.use("/admin/voices", requireVoiceEditor);
router.get("/admin/voices/session", (_req,res) => res.json({authenticated:true}));
router.get("/voices/home", async (_req,res) => {
  try {
    await ensureVoiceBankImport();
    await ensureVoiceHomeDefaults();
    res.setHeader("Cache-Control","no-store");
    res.json({voices:(await pool.query(`${select} WHERE v.published AND v.home_visible
      ORDER BY v.home_order,v.id LIMIT 4`)).rows});
  } catch(err) { logger.error({err},"Homepage voices failed"); res.status(503).json({error:"تعذّر تحميل مشاريع التخرّج"}); }
});
// Bounded per-IP rate limit. This measures playback starts, not unique listeners.
const playLimits = new Map<string, { count: number; until: number }>();
router.post("/voices/:id/play", async(req,res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {res.status(400).json({error:"معرّف غير صالح"});return;}
  const now=Date.now(), key=clientIp(req);
  for (const [ip,entry] of playLimits) if(entry.until<=now) playLimits.delete(ip);
  const entry=playLimits.get(key) ?? {count:0,until:now+60000};
  if(entry.count>=40 || (!playLimits.has(key) && playLimits.size>=10000)){
    res.setHeader("Retry-After","60");res.status(429).json({error:"طلبات تشغيل كثيرة"});return;
  }
  entry.count++;playLimits.set(key,entry);
  try {
    const result=await pool.query("UPDATE voices SET play_count=play_count+1 WHERE id=$1 AND published RETURNING id",[id]);
    if(!result.rowCount){res.status(404).json({error:"الصوت غير موجود"});return;}
    res.setHeader("Cache-Control","no-store");res.json({ok:true});
  } catch(err){logger.error({err},"Playback count failed");res.status(503).json({error:"تعذّر تسجيل التشغيل"});}
});
router.get("/voices", async (_req,res) => {
  try {
    await ensureVoiceBankImport();
    await ensureVoiceHomeDefaults();
    res.setHeader("Cache-Control","no-store");
    res.json({voices:(await pool.query(`${select} WHERE v.published${order}`)).rows});
  } catch (err) { logger.error({err},"Voice bank list failed"); res.status(503).json({error:"تعذّر تحميل بنك الأصوات؛ حاول مجدداً"}); }
});
router.get("/admin/voices", async (_req,res) => {
  await ensureVoiceBankImport();
  await ensureVoiceHomeDefaults();
  res.setHeader("Cache-Control","no-store");
  res.json({voices:(await pool.query(select+order)).rows});
});
// Staff only (see the /admin/voices guard above): short-lived link to the original recording.
router.get("/admin/voices/samples/:id/download", async (req,res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {res.status(400).json({error:"معرّف غير صالح"});return;}
  try {
    const {rows} = await pool.query(`SELECT v.name,v.added,s.title,s.audio_url AS "audioUrl"
      FROM samples s JOIN voices v ON v.id=s.voice_id WHERE s.id=$1`,[id]);
    const file = rows.length ? await voiceDownload(rows[0]) : null;
    if (!file) {res.status(404).json({error:"ملف الصوت غير موجود"});return;}
    res.setHeader("Cache-Control","no-store");
    res.json(file);
  } catch(err) {logger.error({err},"Voice download failed");res.status(503).json({error:"تعذّر تحميل الملف؛ حاول مجدداً"});}
});
router.post("/admin/voices/upload-url", async (req,res) => {
  const p = z.object({name:z.string().min(1).max(255),contentType:z.string(),size:z.number().int().positive()}).safeParse(req.body);
  if (!p.success || !validMedia(p.data.contentType,p.data.size,p.data.contentType.startsWith("audio/"))) {
    res.status(400).json({error:"اختر صوتاً حتى 100MB أو صورة JPG/PNG/WebP حتى 10MB"}); return;
  }
  res.json(await createProjectUpload());
});
router.post("/admin/voices/media-metadata", async (req,res) => {
  const p = z.object({objectPath:z.string().max(300),kind:z.enum(["audio","cover"])}).safeParse(req.body);
  if (!p.success) {res.status(400).json({error:"بيانات الملف غير صالحة"});return;}
  try { res.json(await voiceMediaMetadata(p.data.objectPath,p.data.kind)); }
  catch(e) { res.status(400).json({error:e instanceof Error?e.message:"تعذّر قراءة الملف"}); }
});
router.post("/admin/voices", save);
router.put("/admin/voices/:id", save);
async function save(req: import("express").Request,res: import("express").Response) {
  const id = req.params.id ? Number(req.params.id) : null;
  if (id !== null && (!Number.isSafeInteger(id) || id <= 0)) {res.status(400).json({error:"معرّف غير صالح"});return;}
  const parsed = voiceInput.safeParse(req.body);
  if (!parsed.success) {res.status(400).json({error:parsed.error.issues[0].message});return;}
  const p=parsed.data;
  if (id && !p.revision) {res.status(400).json({error:"نسخة السجل مطلوبة؛ أعد تحميل الصفحة"});return;}
  try {
    if (p.coverUrl) await voiceMediaMetadata(p.coverUrl,"cover");
    for (const sample of p.samples) sample.duration=(await voiceMediaMetadata(sample.audioUrl,"audio")).duration!;
  } catch(e) {res.status(400).json({error:e instanceof Error?e.message:"ملف غير صالح"});return;}
  const db=await pool.connect();
  try {
    await db.query("BEGIN");
    const args=[p.name,p.gender,p.age,p.dialect,p.type,JSON.stringify(p.tones),p.coverUrl,p.featured,p.published];
    let voiceId=id;
    if (voiceId) {
      const updated=await db.query(`UPDATE voices SET name=$1,gender=$2,age=$3,dialect=$4,type=$5,tones=$6::jsonb,
        cover_url=$7,featured=$8,published=$9,revision=revision+1,
        title=COALESCE($12,title),course=COALESCE($13,course),
        home_visible=COALESCE($14,home_visible),home_order=COALESCE($15,home_order),home_configured=true
        WHERE id=$10 AND revision=$11 RETURNING id`,
        [...args,voiceId,p.revision,p.title??null,p.course??null,p.homeVisible??null,p.homeOrder??null]);
      if (!updated.rowCount) {await db.query("ROLLBACK");res.status(409).json({error:"تغيّر هذا الصوت أو حُذف؛ أعد تحميل القائمة قبل الحفظ"});return;}
      const owned=await db.query("SELECT id FROM samples WHERE voice_id=$1",[voiceId]);
      const ownedIds=new Set(owned.rows.map(r=>r.id));
      if (p.samples.some(s=>s.id && !ownedIds.has(s.id))) {await db.query("ROLLBACK");res.status(400).json({error:"تسجيل لا ينتمي لهذا الصوت"});return;}
      const keep=p.samples.flatMap(s=>s.id?[s.id]:[]);
      await db.query("DELETE FROM samples WHERE voice_id=$1 AND NOT(id=ANY($2::int[]))",[voiceId,keep]);
    } else {
      if(p.samples.some(s=>s.id)){await db.query("ROLLBACK");res.status(400).json({error:"لا يمكن نقل تسجيل من صوت آخر"});return;}
      voiceId=(await db.query(`INSERT INTO voices(name,gender,age,dialect,type,tones,cover_url,featured,published,
        title,course,home_visible,home_order,home_configured)
        VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,true) RETURNING id`,
        [...args,p.title??"",p.course??"",p.homeVisible??false,p.homeOrder??100])).rows[0].id;
    }
    for (const [position,s] of p.samples.entries()) {
      const values=[voiceId,s.category,s.title,s.duration,s.audioUrl,position];
      if(s.id) await db.query(`UPDATE samples SET category=$2,title=$3,duration=$4,audio_url=$5,sort_order=$6 WHERE voice_id=$1 AND id=$7`,[...values,s.id]);
      else await db.query("INSERT INTO samples(voice_id,category,title,duration,audio_url,sort_order) VALUES($1,$2,$3,$4,$5,$6)",values);
    }
    await db.query("COMMIT");
    res.status(id?200:201).json((await pool.query(select+" WHERE v.id=$1",[voiceId])).rows[0]);
  } catch(err) {await db.query("ROLLBACK");logger.error({err},"Voice bank save failed");res.status(500).json({error:"تعذّر الحفظ؛ لم تُحفظ تغييرات جزئية"});}
  finally {db.release();}
}
router.delete("/admin/voices/:id",async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<=0){res.status(400).json({error:"معرّف غير صالح"});return;}
  const result=await pool.query("DELETE FROM voices WHERE id=$1",[id]);
  if(!result.rowCount){res.status(404).json({error:"الصوت غير موجود"});return;}
  res.json({ok:true});
});
export default router;
