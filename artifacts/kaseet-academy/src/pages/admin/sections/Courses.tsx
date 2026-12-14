/** Section 5 — إدارة الدورات. Staff create/edit (prices admin-only); admin deletes. */
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Archive, ArchiveRestore, AlertTriangle } from 'lucide-react';
import { api } from '../api';
import { Modal, Field, StatusBadge, ConfirmDialog, useToast } from '../components';
import { useAdminAuth } from '../context';
import type { Course } from '@workspace/admin-types';

// Arabic → latin slug (matches the prototype's approach)
function slugify(nameAr: string): string {
  const map: Record<string, string> = {
    'أ': 'a', 'إ': 'i', 'آ': 'a', 'ا': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
    'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'th',
    'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w',
    'ي': 'y', 'ة': 'a', 'ى': 'a', 'ء': '', ' ': '-',
  };
  let out = 'voiceover-';
  const stripped = nameAr.replace(/\(.*?\)/g, '').trim();
  for (const ch of stripped) out += map[ch] !== undefined ? map[ch] : /[a-z0-9-]/i.test(ch) ? ch.toLowerCase() : '';
  return out.replace(/-+/g, '-').replace(/-$/, '').slice(0, 40);
}

interface FormState {
  slug: string; nameAr: string; advanced: boolean;
  onsiteEnabled: boolean; onsiteHours: string; onsiteSessions: string; onsitePrice: string; capacity: string;
  liveEnabled: boolean; liveHours: string; liveSessions: string; livePrice: string;
  imageUrl: string; shortDescription: string; displayOrder: string; isFeatured: boolean;
}
const emptyForm: FormState = {
  slug: '', nameAr: '', advanced: false,
  onsiteEnabled: false, onsiteHours: '', onsiteSessions: '', onsitePrice: '', capacity: '',
  liveEnabled: false, liveHours: '', liveSessions: '', livePrice: '',
  imageUrl: '', shortDescription: '', displayOrder: '0', isFeatured: false,
};

/** The voice masterclass charges its live (USD) price for both modes — see voiceMasterclassPlan on the server. */
const USD_BOTH_MODES = new Set(['masar-soti']);

/** "16 ساعة · 8 جلسات · 250 د.أ", and which details are still missing instead of "؟". */
function ModeSummary({ hours, sessions, price }: { hours?: number | null; sessions?: number | null; price: string | null }) {
  const parts = [hours != null ? `${hours} ساعة` : null, sessions != null ? `${sessions} جلسات` : null, price].filter(Boolean);
  const missing = [hours == null && 'الساعات', sessions == null && 'عدد الجلسات', price == null && 'السعر'].filter(Boolean);
  return (
    <>
      {parts.length > 0 && <b className="num" style={{ color: 'var(--t1)' }}>{parts.join(' · ')}</b>}
      {missing.length > 0 && <span style={{ color: 'var(--gold)', fontSize: 11.5 }}>{parts.length ? ' · ' : ''}غير مُدخَل: {missing.join('، ')}</span>}
    </>
  );
}

export default function Courses({ onCoursesChanged }: { onCoursesChanged?: () => void } = {}) {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ mode: 'new' } | { mode: 'edit'; course: Course } | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [err, setErr] = useState('');
  const [deleting, setDeleting] = useState<Course | null>(null);

  const load = () => {
    setLoading(true);
    api<{ courses: Course[] }>('/admin/courses')
      .then(d => setCourses(d.courses))
      .catch(e => toast(e.message, 'err'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  function openNew() {
    setForm(emptyForm); setErr('');
    setModal({ mode: 'new' });
  }
  function openEdit(c: Course) {
    setForm({
      slug: c.slug, nameAr: c.nameAr, advanced: c.level === 'advanced',
      onsiteEnabled: c.onsiteEnabled, onsiteHours: c.onsiteHours?.toString() ?? '', onsiteSessions: c.onsiteSessions?.toString() ?? '',
      onsitePrice: c.onsitePriceJOD?.toString() ?? '', capacity: (c.onsiteCapacity ?? c.liveCapacity)?.toString() ?? '',
      liveEnabled: c.liveEnabled, liveHours: c.liveHours?.toString() ?? '', liveSessions: c.liveSessions?.toString() ?? '',
      livePrice: c.livePriceUSD?.toString() ?? '',
      imageUrl: c.imageUrl ?? '', shortDescription: c.shortDescription ?? '',
      displayOrder: c.displayOrder?.toString() ?? '0', isFeatured: c.isFeatured,
    });
    setErr('');
    setModal({ mode: 'edit', course: c });
  }

  const num = (s: string) => (s.trim() === '' ? null : Number(s));

  // Auto-activate rule: at least one enabled mode with hours + price complete.
  // An archived course stays archived through an edit — editing marketing/
  // pricing fields shouldn't silently bring it back to the public site.
  function computeStatus(f: FormState, currentStatus?: 'active' | 'draft' | 'archived'): 'active' | 'draft' | 'archived' {
    if (currentStatus === 'archived') return 'archived';
    const onsiteOk = f.onsiteEnabled && f.onsiteHours && f.onsitePrice;
    const liveOk = f.liveEnabled && f.liveHours && f.livePrice;
    return onsiteOk || liveOk ? 'active' : 'draft';
  }

  async function save() {
    if (!form.nameAr.trim()) { setErr('اسم الدورة مطلوب'); return; }
    // Same rule as the server: a full https:// link, or a path on this site like /course-covers/x.jpg.
    if (form.imageUrl.trim() && !/^(https?:\/\/|\/(?!\/))\S*$/i.test(form.imageUrl.trim())) {
      setErr('رابط الصورة يجب أن يبدأ بـ https:// أو بـ / لصورة من الموقع'); return;
    }
    const fullBody: Record<string, unknown> = {
      nameAr: form.nameAr.trim(),
      level: form.advanced ? 'advanced' : 'beginner',
      status: computeStatus(form, modal?.mode === 'edit' ? modal.course.status : undefined),
      onsiteEnabled: form.onsiteEnabled,
      onsiteHours: num(form.onsiteHours), onsiteSessions: num(form.onsiteSessions),
      onsiteCapacity: num(form.capacity),
      liveEnabled: form.liveEnabled,
      liveHours: num(form.liveHours), liveSessions: num(form.liveSessions),
      liveCapacity: num(form.capacity),
      imageUrl: form.imageUrl.trim() || null,
      shortDescription: form.shortDescription.trim() || null,
      displayOrder: num(form.displayOrder) ?? 0,
      isFeatured: form.isFeatured,
    };
    fullBody.onsitePriceJOD = num(form.onsitePrice);
    fullBody.livePriceUSD = num(form.livePrice);

    // Existing courses use a PATCH-like PUT payload. Sending every field from
    // a stale modal can otherwise undo a newer change made by another staff
    // member (for example, re-disabling LIVE while only editing the image).
    let body = fullBody;
    if (modal?.mode === 'edit') {
      const current = modal.course;
      const initialCapacity = current.onsiteCapacity ?? current.liveCapacity ?? null;
      const nextCapacity = num(form.capacity);
      const original: Record<string, unknown> = {
        nameAr: current.nameAr,
        level: current.level,
        status: current.status,
        onsiteEnabled: current.onsiteEnabled,
        onsiteHours: current.onsiteHours ?? null,
        onsiteSessions: current.onsiteSessions ?? null,
        liveEnabled: current.liveEnabled,
        liveHours: current.liveHours ?? null,
        liveSessions: current.liveSessions ?? null,
        imageUrl: current.imageUrl ?? null,
        shortDescription: current.shortDescription ?? null,
        displayOrder: current.displayOrder ?? 0,
        isFeatured: current.isFeatured,
        onsitePriceJOD: current.onsitePriceJOD ?? null,
        livePriceUSD: current.livePriceUSD ?? null,
      };
      body = Object.fromEntries(
        Object.entries(fullBody).filter(([key, value]) => {
          if (key === 'onsiteCapacity' || key === 'liveCapacity') {
            return !Object.is(nextCapacity, initialCapacity);
          }
          return !Object.is(value, original[key]);
        }),
      );
    }
    try {
      if (modal?.mode === 'new') {
        await api('/admin/courses', { method: 'POST', body: { slug: form.slug || slugify(form.nameAr), ...body } });
        toast('حُفظت الدورة');
      } else if (modal?.mode === 'edit') {
        await api(`/admin/courses/${modal.course.slug}`, { method: 'PUT', body });
        toast('حُدّثت الدورة');
      }
      setModal(null);
      load();
      onCoursesChanged?.();
    } catch (e: any) { setErr(e.message); }
  }

  async function toggleStatus(c: Course) {
    const next = c.status === 'active' ? 'draft' : 'active';
    if (next === 'active') {
      const onsiteOk = c.onsiteEnabled && c.onsiteHours && c.onsitePriceJOD;
      const liveOk = c.liveEnabled && c.liveHours && c.livePriceUSD;
      if (!onsiteOk && !liveOk) { toast('يجب إكمال بيانات نمط واحد على الأقل (ساعات وسعر) قبل التفعيل', 'err'); return; }
    }
    try {
      await api(`/admin/courses/${c.slug}`, { method: 'PUT', body: { status: next } });
      setCourses(prev => prev.map(x => x.slug === c.slug ? { ...x, status: next } : x));
      onCoursesChanged?.();
      toast(next === 'active' ? 'فُعّلت الدورة' : 'حُفظت كمسوَّدة');
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function archiveCourse(c: Course) {
    try {
      await api(`/admin/courses/${c.slug}`, { method: 'PUT', body: { status: 'archived' } });
      setCourses(prev => prev.map(x => x.slug === c.slug ? { ...x, status: 'archived' } : x));
      onCoursesChanged?.();
      toast('أُرشفت الدورة — لن تظهر على الموقع، وبياناتها محفوظة');
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function unarchiveCourse(c: Course) {
    try {
      await api(`/admin/courses/${c.slug}`, { method: 'PUT', body: { status: 'draft' } });
      setCourses(prev => prev.map(x => x.slug === c.slug ? { ...x, status: 'draft' } : x));
      onCoursesChanged?.();
      toast('أُعيدت الدورة كمسوَّدة — لن تظهر على الموقع حتى تُفعَّل');
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function doDelete() {
    if (!deleting) return;
    try {
      await api(`/admin/courses/${deleting.slug}`, { method: 'DELETE' });
      toast('حُذفت الدورة');
      setDeleting(null);
      load();
      onCoursesChanged?.();
    } catch (e: any) { toast(e.message, 'err'); setDeleting(null); }
  }

  // Price fields disabled for consultants only when editing a price-locked course.
  // Creating a new course: both admin and consultant may set prices freely.
  const priceDisabled = !isAdmin && modal?.mode === 'edit' && !!(modal as any).course?.priceLocked;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
        <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
        {isAdmin
          ? <button className="ka-btn ka-btn--violet" onClick={openNew}><Plus size={15} /> دورة جديدة</button>
          : <span style={{ fontSize: 12.5, color: 'var(--t4)', alignSelf: 'center' }}>عرض فقط — تعديل الدورات والأسعار للمدير</span>}
      </div>
      {loading ? <div className="ka-empty">جارٍ التحميل…</div> : (
        <div className="ka-grid-cards">
          {courses.map(c => (
            <div key={c.slug} className={`ka-card${c.level === 'advanced' ? ' is-advanced' : ''}${c.status !== 'active' ? ' is-draft' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, lineHeight: 1.4 }}>{c.nameAr}</h3>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                <StatusBadge tone={c.status === 'active' ? 'green' : 'gray'}>{c.status === 'active' ? 'فعّالة' : c.status === 'archived' ? 'مؤرشفة' : 'مسوَّدة'}</StatusBadge>
                <StatusBadge tone={c.level === 'advanced' ? 'violet' : 'gold'}>{c.level === 'advanced' ? 'متقدّم' : 'مبتدئ'}</StatusBadge>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13, color: 'var(--t3)', marginBottom: 16 }}>
                <span>حضوري: {c.onsiteEnabled
                  ? <ModeSummary hours={c.onsiteHours} sessions={c.onsiteSessions}
                      price={USD_BOTH_MODES.has(c.slug)
                        ? (c.livePriceUSD != null ? `$${c.livePriceUSD} (نفس سعر الأونلاين)` : null)
                        : (c.onsitePriceJOD != null ? `${c.onsitePriceJOD} د.أ` : null)} />
                  : <i style={{ color: 'var(--t4)' }}>غير متاح</i>}</span>
                <span>أونلاين: {c.liveEnabled
                  ? <ModeSummary hours={c.liveHours} sessions={c.liveSessions} price={c.livePriceUSD != null ? `$${c.livePriceUSD}` : null} />
                  : <i style={{ color: 'var(--t4)' }}>غير متاح</i>}</span>
                <span>السعة: <b className="num" style={{ color: 'var(--t1)' }}>{c.onsiteCapacity ?? c.liveCapacity ?? '—'}</b></span>
                <span className="num" style={{ fontSize: 11, color: 'var(--t4)', direction: 'ltr', textAlign: 'right' }}>/{c.slug}</span>
              </div>
              {isAdmin && <div style={{ display: 'flex', gap: 8 }}>
                {c.status === 'archived' ? (
                  <button className="ka-toggle-btn" onClick={() => unarchiveCourse(c)}>
                    <ArchiveRestore size={13} /> إلغاء الأرشفة
                  </button>
                ) : (
                  <button className={`ka-toggle-btn${c.status === 'active' ? ' is-on' : ''}`} onClick={() => toggleStatus(c)}>
                    {c.status === 'active' ? '✓ فعّالة' : 'تفعيل'}
                  </button>
                )}
                <button className="ka-icon-btn" title="تعديل" onClick={() => openEdit(c)}><Pencil size={14} /></button>
                {c.status !== 'archived' && (
                  <button className="ka-icon-btn" title="أرشفة — تخفيها عن الموقع دون حذف بياناتها" onClick={() => archiveCourse(c)}>
                    <Archive size={14} />
                  </button>
                )}
                <button className="ka-icon-btn" title="حذف" onClick={() => setDeleting(c)}><Trash2 size={14} /></button>
              </div>}
            </div>
          ))}
          {isAdmin && <button className="ka-add-card" onClick={openNew}>
            <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,193,7,.16)', display: 'grid', placeContent: 'center' }}><Plus size={20} /></span>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>دورة جديدة</span>
          </button>}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'new' ? 'دورة جديدة' : `تعديل: ${modal.mode === 'edit' ? modal.course.nameAr : ''}`}
          sub="تكفي الحقول التسويقية — الاسم التقني والرابط يتولّاهما النظام تلقائياً."
          onClose={() => setModal(null)}
        >
          {err && <div className="ka-form-err">{err}</div>}
          <Field label="اسم الدورة بالعربية *">
            <input value={form.nameAr} onChange={e => setForm(f => ({ ...f, nameAr: e.target.value }))}
              placeholder="مثال: التعليق الصوتي للإعلانات (مستوى متقدم)" disabled={modal.mode === 'edit'} />
          </Field>
          {modal.mode === 'new' && form.nameAr && (
            <div className="num" style={{ fontSize: 11.5, color: 'var(--t4)', margin: '-8px 0 12px', direction: 'ltr', textAlign: 'left' }}>/{form.slug || slugify(form.nameAr)}</div>
          )}
          <div className="ka-checkbox-row">
            <input type="checkbox" id="cAdvanced" checked={form.advanced} onChange={e => setForm(f => ({ ...f, advanced: e.target.checked }))} />
            <label htmlFor="cAdvanced">هذه دورة من المستوى المتقدّم (لون بنفسجي مميَّز تلقائياً)</label>
          </div>

          <div className="ka-mode-section">
            <h4>النمط الحضوري <StatusBadge tone="gold">اختياري</StatusBadge></h4>
            <div className="ka-checkbox-row">
              <input type="checkbox" id="onsiteEnabled" checked={form.onsiteEnabled} onChange={e => setForm(f => ({ ...f, onsiteEnabled: e.target.checked }))} />
              <label htmlFor="onsiteEnabled">هذه الدورة تُقدَّم حضورياً</label>
            </div>
            {form.onsiteEnabled && <>
              <div className="ka-grid2">
                <Field label="الساعات"><input type="number" value={form.onsiteHours} onChange={e => setForm(f => ({ ...f, onsiteHours: e.target.value }))} placeholder="16" /></Field>
                <Field label="عدد الجلسات"><input type="number" value={form.onsiteSessions} onChange={e => setForm(f => ({ ...f, onsiteSessions: e.target.value }))} placeholder="8" /></Field>
              </div>
              {USD_BOTH_MODES.has((modal as any)?.course?.slug ?? '') ? (
                // One USD price for both modes: there is no separate onsite price to edit.
                <Field label="السعر" hint="لتغيير السعر عدّل «سعر الأونلاين» بالأسفل — ينطبق على النمطين.">
                  <div style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', color: 'var(--t2)', fontSize: 13 }}>
                    نفس سعر الأونلاين بالدولار{form.livePrice ? <> — <b className="num" style={{ color: 'var(--t1)' }}>${form.livePrice}</b></> : null}
                  </div>
                </Field>
              ) : (
                <Field label="السعر (دينار أردني)" hint={priceDisabled ? 'السعر مقفل — التعديل للمدير فقط' : undefined}>
                  <input type="number" value={form.onsitePrice} onChange={e => setForm(f => ({ ...f, onsitePrice: e.target.value }))} placeholder="250"
                    disabled={priceDisabled} />
                </Field>
              )}
            </>}
          </div>

          <div className="ka-mode-section">
            <h4>نمط الأونلاين المباشر <StatusBadge tone="gold">اختياري</StatusBadge></h4>
            <div className="ka-checkbox-row">
              <input type="checkbox" id="liveEnabled" checked={form.liveEnabled} onChange={e => setForm(f => ({ ...f, liveEnabled: e.target.checked }))} />
              <label htmlFor="liveEnabled">هذه الدورة تُقدَّم مباشرةً تفاعلياً (أونلاين)</label>
            </div>
            {form.liveEnabled && <>
              <div className="ka-grid2">
                <Field label="الساعات"><input type="number" value={form.liveHours} onChange={e => setForm(f => ({ ...f, liveHours: e.target.value }))} placeholder="16" /></Field>
                <Field label="عدد الجلسات"><input type="number" value={form.liveSessions} onChange={e => setForm(f => ({ ...f, liveSessions: e.target.value }))} placeholder="8" /></Field>
              </div>
              <Field label="السعر (دولار أمريكي)" hint={priceDisabled ? 'السعر مقفل — التعديل للمدير فقط' : undefined}>
                <input type="number" value={form.livePrice} onChange={e => setForm(f => ({ ...f, livePrice: e.target.value }))} placeholder="250"
                  disabled={priceDisabled} />
              </Field>
            </>}
          </div>

          <Field label="السعة القصوى للدفعة الواحدة">
            <input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} placeholder="13" />
          </Field>

          <div className="ka-mode-section">
            <h4>ظهورها في الصفحة الرئيسية</h4>
            <Field label="رابط صورة الغلاف" hint="رابط كامل يبدأ بـ https://، أو مسار صورة من الموقع مثل /course-covers/presenter.jpg — تُستخدم في بطاقة الدورة على الرئيسية.">
              <input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://example.com/cover.jpg" />
            </Field>
            <Field label="الوصف القصير (تسويقي)" hint="يظهر على بطاقة الدورة في الرئيسية — حتى 300 حرف.">
              <textarea
                value={form.shortDescription}
                onChange={e => setForm(f => ({ ...f, shortDescription: e.target.value }))}
                maxLength={300}
                rows={3}
                placeholder="جملة أو جملتان تلخّصان الدورة للزائر."
                style={{ width: '100%', resize: 'vertical', font: 'inherit' }}
              />
            </Field>
            <div className="ka-grid2">
              <Field label="ترتيب الظهور" hint="الأصغر يظهر أولاً">
                <input type="number" value={form.displayOrder} onChange={e => setForm(f => ({ ...f, displayOrder: e.target.value }))} placeholder="0" />
              </Field>
              <Field label="البطاقة المميّزة">
                <div className="ka-checkbox-row" style={{ marginTop: 10 }}>
                  <input type="checkbox" id="isFeatured" checked={form.isFeatured} onChange={e => setForm(f => ({ ...f, isFeatured: e.target.checked }))} />
                  <label htmlFor="isFeatured">اجعلها البطاقة الكبيرة المميّزة في الرئيسية</label>
                </div>
              </Field>
            </div>
          </div>

          <div className="ka-hint-box">
            <span><AlertTriangle size={16} strokeWidth={2} aria-hidden="true" /></span>
            <span>
              {(() => {
                const status = computeStatus(form, modal.mode === 'edit' ? modal.course.status : undefined);
                if (status === 'archived') return <>الدورة <b>مؤرشفة</b> — تعديل هذه البيانات لن يُعيدها للموقع؛ لإعادتها: زر «إلغاء الأرشفة» في القائمة.</>;
                return status === 'active'
                  ? <>الدورة ستُحفَظ <b>فعّالة</b> — نمط واحد على الأقل مكتمل الساعات والسعر.</>
                  : <>الدورة ستُحفَظ كـ<b>مسوَّدة</b> ولن تظهر على الموقع حتى تُفعَّل — يلزم نمط واحد على الأقلّ بساعاته وسعره كاملَين.</>;
              })()}
            </span>
          </div>

          <div className="ka-form-actions">
            <button className="ka-btn ka-btn--violet" style={{ flex: 1, justifyContent: 'center' }} onClick={save}>✓ حفظ الدورة</button>
            <button className="ka-btn ka-btn--ghost" onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="حذف الدورة"
          message={`سيتم حذف «${deleting.nameAr}» نهائياً. لا يمكن التراجع عن هذا الإجراء.`}
          confirmLabel="حذف نهائي" danger
          onConfirm={doDelete} onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
