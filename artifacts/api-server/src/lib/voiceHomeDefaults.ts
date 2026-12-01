import { pool } from "@workspace/db";

// Initialize existing graduates once. Saved engineer choices always win.
// No schema migrations here: new columns are managed through the normal DB schema.
let pending: Promise<void> | undefined;
let ready = false;
export function ensureVoiceHomeDefaults() {
  if (ready) return Promise.resolve();
  if (!pending) pending = initialize().then(() => { ready = true; }).finally(() => { pending = undefined; });
  return pending;
}
async function initialize() {
  const graduates = [
    ["رغد يغنم", "رغد يغنم", "صوتٌ واحد… بكلّ الألوان"],
    ["محمد صفوت سواس", "محمد صفوت", "دفءٌ يجعل الحكاية أقرب"],
    ["ليلاس جروان", "ليلاس جروان", "وضوحٌ يجعلك تُصغي"],
    ["طارق المومني", "طارق المومني", "هدوءٌ يجعل الحكاية تُصدَّق"],
  ];
  for (const [position, [oldName, name, title]] of graduates.entries()) {
    await pool.query(`UPDATE voices SET name=$2,title=$3,course=$4,
      home_visible=true,home_order=$5,home_configured=true,revision=revision+1
      WHERE id=(SELECT id FROM voices WHERE name IN ($1,$2)
        AND NOT home_configured ORDER BY id LIMIT 1) AND NOT home_configured`,
    [oldName, name, title, "أساسيات التعليق الصوتي", position + 1]);
  }
}
