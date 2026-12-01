import { useRef, useState } from 'react';
import { Plus, X, Flag, Play } from 'lucide-react';

export type SegRow = { label: string; time: string };

/** Parse "MM:SS" (minutes may exceed 59) or plain seconds. Returns null when invalid. */
export function parseTime(v: string): number | null {
  const s = v.trim();
  if (/^\d+$/.test(s)) return Number.isFinite(Number(s)) ? Number(s) : null;
  const m = s.match(/^(\d+):([0-5]\d)$/);
  const seconds = m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  return Number.isFinite(seconds) ? seconds : null;
}
export const toMMSS = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** Validates rows against backend rules; returns error string or parsed segments. */
export function validateSegments(rows: SegRow[], duration: number | null): string | { label: string; startSeconds: number }[] {
  const out: { label: string; startSeconds: number }[] = [];
  if (rows.length > 30) return 'الحد الأقصى 30 لوناً';
  const seen = new Set<string>();
  for (const [i, r] of rows.entries()) {
    const label = r.label.trim();
    if (!label) return `أدخل اسم اللون في السطر ${i + 1}`;
    if (label.length > 60) return 'اسم اللون يجب ألا يتجاوز 60 حرفاً';
    if (seen.has(label)) return `اسم اللون «${label}» مكرر`;
    seen.add(label);
    const t = parseTime(r.time);
    if (t === null) return `صيغة الوقت غير صحيحة في «${label}» (استخدم MM:SS)`;
    if (i === 0 && t !== 0) return 'يجب أن يبدأ أول لون عند 0:00';
    if (i > 0 && t <= out[i - 1].startSeconds) return 'يجب أن تكون أوقات البدء تصاعدية';
    if (duration == null || !Number.isFinite(duration) || duration <= 0 || duration > 86400) return 'حدّد مدة صحيحة للتسجيل قبل إضافة الألوان';
    if (t >= duration) return `وقت «${label}» يتجاوز مدة التسجيل`;
    out.push({ label, startSeconds: t });
  }
  return out;
}

export default function SegmentEditor({ rows, onChange, audioUrl, duration, onDuration, disabled = false }: {
  rows: SegRow[]; onChange: (r: SegRow[]) => void; audioUrl: string;
  duration: number | null; onDuration: (duration: number | null) => void; disabled?: boolean;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [playError, setPlayError] = useState('');
  const ready = mediaDuration !== null && !disabled;
  const limit = duration == null ? mediaDuration : mediaDuration == null ? duration : Math.min(duration, mediaDuration);
  const validation = validateSegments(rows, limit);
  const upd = (i: number, k: keyof SegRow, v: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  function capture(i: number) {
    const a = audio.current;
    if (!ready || !a || i === 0 || !Number.isFinite(a.currentTime)) return;
    // Read directly at the click, not the last (potentially stale) timeupdate.
    upd(i, 'time', toMMSS(a.currentTime));
  }
  async function preview(time: number) {
    const a = audio.current;
    if (!ready || !a) return;
    try {
      a.currentTime = time;
      setCurrentTime(time);
      await a.play();
      setPlayError('');
    } catch { setPlayError('تعذّر تشغيل المعاينة. حاول مجدداً من مشغّل الصوت.'); }
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {audioUrl && <audio ref={audio} controls src={audioUrl} preload="metadata" style={{ width: '100%' }}
        aria-label="معاينة التسجيل لتحديد ألوان الأداء"
        onLoadedMetadata={e => {
          const d = e.currentTarget.duration;
          const valid = Number.isFinite(d) && d > 0 ? d : null;
          setMediaDuration(valid); onDuration(valid);
        }}
        onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
        onSeeked={e => setCurrentTime(e.currentTarget.currentTime)}
        onError={() => { setMediaDuration(null); onDuration(null); setPlayError('تعذّر تحميل الصوت. يمكنك تعديل الأوقات يدوياً.'); }} />}
      <div style={{ color: 'var(--t3)', fontSize: 12 }}>
        موضع الاستماع: <span dir="ltr">{toMMSS(currentTime)}</span> — حرّك مؤشر المشغّل ثم اضغط «تحديد البداية هنا». يُسجّل الوقت بالثانية الكاملة، ولا يُحفظ إلا عند الضغط على حفظ.
      </div>
      {playError && <div role="alert" className="ka-form-err">{playError}</div>}
      {rows.map((r, i) => {
        const time = parseTime(r.time);
        return <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="num" style={{ width: 18, color: 'var(--t3)', fontSize: 12 }}>{i + 1}</span>
          <input style={{ flex: '1 1 140px', minWidth: 0 }} disabled={disabled} maxLength={60} aria-label={`اسم اللون ${i + 1}`} placeholder="اسم اللون (مثل: وثائقي)" value={r.label} onChange={e => upd(i, 'label', e.target.value)} />
          <input style={{ width: 84, direction: 'ltr', textAlign: 'center' }} placeholder="0:00" value={r.time}
            disabled={i === 0 || disabled} onChange={e => upd(i, 'time', e.target.value)} aria-label={`وقت البدء MM:SS للون ${i + 1}`} />
          <button type="button" className="ka-icon-btn" disabled={disabled} aria-label={`حذف اللون ${i + 1}`} title="حذف" onClick={() => onChange(rows.filter((_, j) => j !== i).map((r, j) => j === 0 ? { ...r, time: '0:00' } : r))}><X size={14} /></button>
          <button type="button" className="ka-btn ka-btn--ghost ka-btn--sm" disabled={!ready || i === 0}
            title={i === 0 ? 'أول لون يبدأ دائماً عند 0:00' : 'استخدام موضع الاستماع الحالي'}
            onClick={() => capture(i)}><Flag size={13} /> تحديد البداية هنا</button>
          <button type="button" className="ka-btn ka-btn--ghost ka-btn--sm"
            disabled={!ready || time === null || limit === null || time >= limit}
            onClick={() => time !== null && preview(time)}><Play size={13} /> استماع من البداية</button>
        </div>;
      })}
      {typeof validation === 'string' && <div role="alert" className="ka-form-err">{validation}</div>}
      <button type="button" className="ka-btn ka-btn--ghost ka-btn--sm" style={{ alignSelf: 'flex-start' }}
        disabled={disabled || rows.length >= 30}
        onClick={() => onChange([...rows, { label: '', time: rows.length ? '' : '0:00' }])}>
        <Plus size={13} /> إضافة لون
      </button>
    </div>
  );
}
