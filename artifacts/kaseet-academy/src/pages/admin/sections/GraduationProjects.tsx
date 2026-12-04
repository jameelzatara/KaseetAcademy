/** مشاريع التخرج — owner + sound engineer: CRUD, publish toggle, audio/cover upload. */
import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Upload, Eye, EyeOff, Play, Pause } from 'lucide-react';
import { api } from '../api';
import { Modal, Field, StatusBadge, TableCard, ConfirmDialog, useToast } from '../components';
import { mediaUrl, type GraduationProject } from '@/pages/GraduationProjectsPage';
import SegmentEditor, { parseTime, toMMSS, validateSegments, type SegRow } from './SegmentEditor';

type Accent = 'gold' | 'orange' | 'red' | 'cream';
type Form = { title: string; studentName: string; category: string; description: string; audioUrl: string; coverUrl: string; published: boolean; accent: Accent; duration: string; segments: SegRow[] };
const emptyForm: Form = { title: '', studentName: '', category: '', description: '', audioUrl: '', coverUrl: '', published: true, accent: 'gold', duration: '', segments: [] };
const ACCENTS: { v: Accent; c: string; n: string }[] = [
  { v: 'gold', c: '#FFC107', n: 'ذهبي' }, { v: 'orange', c: '#FF852B', n: 'برتقالي' }, { v: 'red', c: '#EE4C3C', n: 'أحمر' }, { v: 'cream', c: '#F4EFE4', n: 'كريمي' },
];

/** Read duration from a local file via a temporary object URL (always revoked). */
function readDuration(file: File) {
  return new Promise<number | null>(resolve => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (v: number | null) => { URL.revokeObjectURL(url); a.removeAttribute('src'); resolve(v); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) && a.duration > 0 ? a.duration : null);
    a.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
    a.src = url;
  });
}

const AUDIO_MAX = 100 * 1024 * 1024;
const COVER_MAX = 10 * 1024 * 1024;
const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function putWithProgress(url: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`فشل رفع الملف (${xhr.status})`)));
    xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء الرفع'));
    xhr.send(file);
  });
}

function Uploader({ kind, value, onChange, onBusy, onFile }: { kind: 'audio' | 'cover'; value: string; onChange: (v: string) => void; onBusy: (b: boolean) => void; onFile?: (f: File) => void | Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');

  async function pick(file: File) {
    setErr('');
    if (kind === 'audio') {
      if (!file.type.startsWith('audio/')) return setErr('يجب أن يكون الملف صوتياً');
      if (file.size > AUDIO_MAX) return setErr('الحد الأقصى للملف الصوتي 100 ميغابايت');
    } else {
      if (!COVER_TYPES.includes(file.type)) return setErr('الصيغ المسموحة: JPG, PNG, WEBP');
      if (file.size > COVER_MAX) return setErr('الحد الأقصى للصورة 10 ميغابايت');
    }
    setName(file.name); setProgress(0); onBusy(true);
    try {
      const { uploadUrl, objectPath } = await api<{ uploadUrl: string; objectPath: string }>(
        '/admin/graduation-projects/upload-url', { method: 'POST', body: { name: file.name, contentType: file.type, size: file.size } });
      await putWithProgress(uploadUrl, file, setProgress);
      onChange(objectPath);
      await onFile?.(file);
      setProgress(null);
    } catch (e: any) {
      setErr(e?.message ?? 'فشل الرفع'); setProgress(null);
    } finally { onBusy(false); }
  }

  const url = mediaUrl(value);
  return (
    <div>
      <input ref={input} type="file" hidden accept={kind === 'audio' ? 'audio/*' : COVER_TYPES.join(',')}
        onChange={e => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ''; }} />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="ka-btn ka-btn--ghost ka-btn--sm" disabled={progress !== null} onClick={() => input.current?.click()}>
          <Upload size={13} /> {value ? 'استبدال الملف' : kind === 'audio' ? 'رفع ملف صوتي' : 'رفع صورة'}
        </button>
        {value && progress === null && kind === 'cover' && (
          <button type="button" className="ka-btn ka-btn--ghost ka-btn--sm" onClick={() => onChange('')}>إزالة</button>
        )}
        {value && progress === null && <StatusBadge tone="green">تم الرفع</StatusBadge>}
      </div>
      {progress !== null && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--t3)', marginBottom: 5 }}>{name} — {progress}%</div>
          <div style={{ height: 6, borderRadius: 4, background: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--gold)', transition: 'width .2s' }} />
          </div>
        </div>
      )}
      {err && <div className="ka-form-err" style={{ marginTop: 8 }}>{err}</div>}
      {url && progress === null && kind === 'cover' && <img src={url} alt="" style={{ marginTop: 10, width: 140, height: 88, objectFit: 'cover', borderRadius: 10 }} />}
    </div>
  );
}

export default function GraduationProjects() {
  const toast = useToast();
  const [rows, setRows] = useState<GraduationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [modal, setModal] = useState<{ mode: 'new' } | { mode: 'edit'; row: GraduationProject } | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const initialForm = useRef(JSON.stringify(emptyForm));
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState({ audio: false, cover: false });
  const [notice, setNotice] = useState('');
  const [del, setDel] = useState<GraduationProject | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [previewDuration, setPreviewDuration] = useState<number | null>(null);

  function openEditor(row?: GraduationProject) {
    const draft: Form = row ? {
      title: row.title, studentName: row.studentName, category: row.category ?? '',
      description: row.description ?? '', audioUrl: row.audioUrl, coverUrl: row.coverUrl ?? '',
      published: row.published, accent: row.accent ?? 'gold',
      duration: row.durationSeconds ? toMMSS(row.durationSeconds) : '',
      segments: (row.segments ?? []).map(x => ({ label: x.label, time: toMMSS(x.startSeconds) })),
    } : { ...emptyForm, segments: [] };
    initialForm.current = JSON.stringify(draft);
    setForm(draft); setErr(''); setNotice('');
    setModal(row ? { mode: 'edit', row } : { mode: 'new' });
  }

  function requestClose() {
    if (busy.audio || busy.cover || saving) return;
    if (JSON.stringify(form) !== initialForm.current &&
        !window.confirm('لديك تعديلات غير محفوظة على بيانات المشروع أو توقيتاته. هل تريد إغلاق المحرّر والتخلّي عنها؟')) return;
    setModal(null);
  }

  const load = () => {
    setLoading(true); setLoadErr('');
    api<{ projects: GraduationProject[] }>('/admin/graduation-projects')
      .then(d => setRows(d.projects ?? []))
      .catch(e => setLoadErr(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  useEffect(() => () => audio.current?.pause(), []);
  useEffect(() => {
    setPreviewDuration(null);
    if (modal) { audio.current?.pause(); setPlaying(null); }
  }, [modal, form.audioUrl]);

  function togglePlay(r: GraduationProject) {
    if (playing === r.id) { audio.current?.pause(); setPlaying(null); return; }
    audio.current?.pause();
    const a = new Audio(mediaUrl(r.audioUrl) ?? '');
    a.onended = () => setPlaying(null);
    a.play().then(() => setPlaying(r.id)).catch(() => toast('تعذّر تشغيل الملف', 'err'));
    audio.current = a;
  }

  async function save() {
    if (!form.studentName.trim()) return setErr('اسم الطالب مطلوب');
    if (!form.audioUrl) return setErr('الملف الصوتي مطلوب');
    if (busy.audio || busy.cover) return setErr('انتظر اكتمال الرفع');
    let duration: number | null = null;
    if (form.duration.trim()) {
      duration = parseTime(form.duration);
      if (duration === null || duration <= 0 || duration > 86400) return setErr('مدة التسجيل غير صحيحة (MM:SS)');
    }
    const segs = validateSegments(form.segments, duration);
    if (typeof segs === 'string') return setErr(segs);
    if (previewDuration !== null) {
      const previewCheck = validateSegments(form.segments, previewDuration);
      if (typeof previewCheck === 'string') return setErr(previewCheck);
    }
    const title = form.title.trim() || `عيّنة صوتية — ${form.studentName.trim()}`;
    setSaving(true); setErr('');
    const body = {
      title, studentName: form.studentName.trim(), category: form.category.trim(),
      description: form.description.trim(), audioUrl: form.audioUrl, coverUrl: form.coverUrl || null, published: form.published,
      accent: form.accent, durationSeconds: duration, segments: segs,
    };
    try {
      if (modal?.mode === 'edit') {
        await api(`/admin/graduation-projects/${modal.row.id}`, { method: 'PATCH', body });
        toast('حُدّث المشروع');
      } else {
        await api('/admin/graduation-projects', { method: 'POST', body });
        toast('أُضيف المشروع');
      }
      setModal(null); load();
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  }

  async function togglePublish(r: GraduationProject) {
    try {
      await api(`/admin/graduation-projects/${r.id}`, { method: 'PATCH', body: { published: !r.published } });
      setRows(rs => rs.map(x => (x.id === r.id ? { ...x, published: !r.published } : x)));
      toast(r.published ? 'أُخفي المشروع من الموقع' : 'نُشر المشروع');
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function remove() {
    if (!del) return;
    try {
      await api(`/admin/graduation-projects/${del.id}`, { method: 'DELETE' });
      toast('حُذف المشروع'); setDel(null); load();
    } catch (e: any) { toast(e.message, 'err'); setDel(null); }
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <>
      <TableCard
        title={`مشاريع التخرّج${rows.length ? ` (${rows.length})` : ''}`}
        loading={loading}
        empty={!loading && (loadErr ? `تعذّر التحميل: ${loadErr}` : rows.length === 0 && 'لا مشاريع بعد — أضف أول مشروع تخرّج')}
        actions={<>
          <a className="ka-btn ka-btn--ghost ka-btn--sm" href={`${import.meta.env.BASE_URL.replace(/\/?$/, '/')}graduation-projects`} target="_blank" rel="noreferrer">الصفحة العامة</a>
          <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
          <button className="ka-btn ka-btn--violet ka-btn--sm" onClick={() => openEditor()}><Plus size={14} /> مشروع جديد</button>
        </>}
      >
        <table>
          <thead><tr><th /><th>الطالب</th><th>الألوان</th><th>التصنيف</th><th>الحالة</th><th>التاريخ</th><th /></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td><button className="ka-icon-btn" title="استماع" onClick={() => togglePlay(r)}>{playing === r.id ? <Pause size={14} /> : <Play size={14} />}</button></td>
                <td style={{ color: 'var(--t1)', fontWeight: 700 }}>{r.studentName}</td>
                <td>{r.segments?.length ? r.segments.map(x => x.label).join('، ') : '—'}{r.durationSeconds ? ` · ${toMMSS(r.durationSeconds)}` : ''}</td>
                <td>{r.category || '—'}</td>
                <td><StatusBadge tone={r.published ? 'green' : 'gray'}>{r.published ? 'منشور' : 'مسودة'}</StatusBadge></td>
                <td className="num">{new Date(r.createdAt).toLocaleDateString('ar-JO-u-nu-latn')}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="ka-icon-btn" title={r.published ? 'إخفاء' : 'نشر'} onClick={() => togglePublish(r)}>{r.published ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                  <button className="ka-icon-btn" title="تعديل" onClick={() => openEditor(r)}><Pencil size={14} /></button>
                  <button className="ka-icon-btn" title="حذف" onClick={() => setDel(r)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>

      {modal && (
        <Modal title={modal.mode === 'new' ? 'مشروع تخرّج جديد' : `تعديل: ${modal.mode === 'edit' ? modal.row.studentName : ''}`} onClose={requestClose} width={520}>
          {err && <div className="ka-form-err">{err}</div>}
          {notice && <div className="ka-form-err" style={{ background: 'rgba(255,193,7,.12)', color: 'var(--gold)' }}>{notice}</div>}
          <Field label="اسم الطالب *" hint="يظهر عنواناً رئيسياً للبطاقة"><input value={form.studentName} onChange={e => set('studentName', e.target.value)} /></Field>
          <Field label="صورة الطالب (اختياري)" hint="JPG / PNG / WEBP حتى 10 ميغابايت — بدونها تظهر الأحرف الأولى"><Uploader kind="cover" value={form.coverUrl} onChange={v => set('coverUrl', v)} onBusy={b => setBusy(x => ({ ...x, cover: b }))} /></Field>
          <Field label="لون البطاقة">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {ACCENTS.map(a => (
                <button key={a.v} type="button" className="ka-btn ka-btn--ghost ka-btn--sm" aria-pressed={form.accent === a.v} onClick={() => set('accent', a.v)}
                  style={{ outline: form.accent === a.v ? '2px solid var(--gold)' : 'none' }}>
                  <span style={{ width: 14, height: 14, borderRadius: '50%', background: a.c, display: 'inline-block' }} /> {a.n}
                </button>
              ))}
            </div>
          </Field>
          <Field label="الملف الصوتي *" hint="أي صيغة صوتية حتى 100 ميغابايت — تُقرأ المدة تلقائياً">
            <Uploader kind="audio" value={form.audioUrl} onBusy={b => setBusy(x => ({ ...x, audio: b }))}
              onChange={v => {
                setForm(f => {
                  if (f.audioUrl && f.audioUrl !== v && f.segments.length) setNotice('استُبدل الملف الصوتي، فحُذفت الألوان السابقة لأن أوقاتها لم تعد صالحة. أعد إضافتها.');
                  return { ...f, audioUrl: v, duration: '', segments: f.audioUrl && f.audioUrl !== v ? [] : f.segments };
                });
              }}
              onFile={async f => {
                const d = await readDuration(f);
                if (d) set('duration', toMMSS(Math.round(d)));
                else setNotice('تعذّر قراءة مدة الملف تلقائياً، أدخلها يدوياً.');
              }} />
          </Field>
          <Field label="مدة التسجيل" hint="MM:SS — يمكن تصحيحها يدوياً"><input style={{ direction: 'ltr', width: 110, textAlign: 'center' }} placeholder="1:45" value={form.duration} onChange={e => set('duration', e.target.value)} /></Field>
          <Field label="ألوان الأداء وأوقاتها" hint="أول لون يبدأ عند 0:00، والأوقات تصاعدية وأقل من المدة. اتركها فارغة إن لم يكن التسجيل مقسّماً.">
            <SegmentEditor key={form.audioUrl} rows={form.segments} onChange={r => set('segments', r)}
              audioUrl={mediaUrl(form.audioUrl) ?? ''} duration={parseTime(form.duration)}
              onDuration={setPreviewDuration} disabled={saving || busy.audio} />
          </Field>
          <Field label="التصنيف العام (اختياري)" hint="يُستخدم للتصفية إن لم تُحدَّد ألوان"><input value={form.category} onChange={e => set('category', e.target.value)} /></Field>
          <Field label="وصف قصير"><textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} /></Field>
          <div className="ka-checkbox-row">
            <input type="checkbox" id="gpPub" checked={form.published} onChange={e => set('published', e.target.checked)} />
            <label htmlFor="gpPub">منشور على الموقع</label>
          </div>
          <div className="ka-form-actions">
            <button className="ka-btn ka-btn--violet" style={{ flex: 1, justifyContent: 'center' }} onClick={save} disabled={saving || busy.audio || busy.cover}>{saving ? 'جارٍ الحفظ…' : busy.audio || busy.cover ? 'جارٍ الرفع…' : 'حفظ'}</button>
            <button className="ka-btn ka-btn--ghost" disabled={busy.audio || busy.cover || saving} onClick={requestClose}>إلغاء</button>
          </div>
        </Modal>
      )}

      {del && (
        <ConfirmDialog title="حذف المشروع" danger confirmLabel="حذف نهائياً"
          message={`ستُحذف عيّنة ${del.studentName} ولن يظهر على الموقع. لا يمكن التراجع.`}
          onConfirm={remove} onCancel={() => setDel(null)} />
      )}
    </>
  );
}
