/** Section 4 — الدفعات والمقاعد. Staff can view; only admin toggles is_open and manages cohorts. */
import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Users, Pencil, BookOpen, Plus, Trash2, Check } from 'lucide-react';
import { api, COURSE_NAMES, ORDER_STATUS, fmtDate } from '../api';
import { Modal, Field, StatusBadge, ConfirmDialog, useToast } from '../components';
import { useAdminAuth } from '../context';
import type { CohortSeat, Order, Course } from '@workspace/admin-types';
import Courses from './Courses';
import CohortRoster from './CohortRoster';

type CohortTab = 'open' | 'running' | 'ended';
const TAB_LABEL: Record<CohortTab, string> = { open: 'قادمة', running: 'جارية', ended: 'منتهية' };

type OperationalCohort = CohortSeat & {
  courseSlug?: string;
  level?: 'beginner' | 'advanced';
  mode?: 'onsite' | 'live';
  trainer?: string;
  start?: string;
  end?: string;
  days?: string;
  time24?: string | null;
  timeAr?: string | null;
  platform?: string;
  status?: CohortTab;
};

interface FormState {
  courseSlug: string;
  level: string;
  mode: string;
  trainer: string;
  start: string;
  end: string;
  days: string;
  time24: string;
  /** Stored value (may be a range like 17:00-19:00); kept when the start time is not changed. */
  time24Orig: string;
  timeAr: string;
  platform: string;
  capacity: string;
  enrolled: string;
  isOpen: boolean;
}

const emptyForm: FormState = {
  courseSlug: '',
  level: 'beginner',
  mode: '',
  trainer: '',
  start: '',
  end: '',
  days: '',
  time24: '',
  time24Orig: '',
  timeAr: '',
  platform: '',
  capacity: '',
  enrolled: '0',
  isOpen: true,
};

export default function Cohorts({ goTo }: { goTo?: (key: string) => void }) {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const toast = useToast();
  const [seats, setSeats] = useState<OperationalCohort[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<number | null>(null);
  const [cohortOrders, setCohortOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [modal, setModal] = useState<{ mode: 'new' } | { mode: 'edit'; cohort: OperationalCohort } | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editErr, setEditErr] = useState('');
  const [deleting, setDeleting] = useState<OperationalCohort | null>(null);
  const [showCourseManager, setShowCourseManager] = useState(false);
  const [tab, setTab] = useState<CohortTab>('open');
  const [courseF, setCourseF] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      api<{ seats: OperationalCohort[] }>('/admin/cohorts'),
      api<{ courses: Course[] }>('/admin/courses')
    ])
      .then(([d1, d2]) => {
        setSeats(d1.seats);
        setCourses(d2.courses);
      })
      .catch(e => toast(e.message, 'err'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  // Update available modes when course changes, or clear mode if no longer supported
  const selectedCourse = courses.find(c => c.slug === form.courseSlug);
  useEffect(() => {
    if (selectedCourse && form.mode) {
      if (form.mode === 'onsite' && !selectedCourse.onsiteEnabled) setForm(f => ({ ...f, mode: '' }));
      if (form.mode === 'live' && !selectedCourse.liveEnabled) setForm(f => ({ ...f, mode: '' }));
    }
  }, [form.courseSlug, courses]);

  async function toggleOpen(cohortId: number, isOpen: boolean) {
    try {
      await api(`/admin/cohorts/${cohortId}/seats`, { method: 'POST', body: { isOpen } });
      setSeats(prev => prev.map(s => s.cohortId === cohortId ? { ...s, isOpen } : s));
      toast(isOpen ? 'فُتح التسجيل' : 'أُغلق التسجيل');
    } catch (e: any) { toast(e.message, 'err'); }
  }

  function openNew() {
    setForm({ ...emptyForm });
    setEditErr('');
    setModal({ mode: 'new' });
  }

  function openEdit(s: OperationalCohort) {
    setForm({
      courseSlug: s.courseSlug ?? '',
      level: s.level ?? 'beginner',
      mode: s.mode ?? '',
      trainer: s.trainer ?? '',
      start: s.start ?? '',
      end: s.end ?? '',
      days: s.days ?? '',
      time24: (s.time24 ?? '').slice(0, 5),
      time24Orig: s.time24 ?? '',
      timeAr: s.timeAr ?? '',
      platform: s.platform ?? '',
      capacity: String(s.capacity ?? ''),
      enrolled: String(s.enrolled ?? '0'),
      isOpen: s.isOpen ?? false,
    });
    setEditErr('');
    setModal({ mode: 'edit', cohort: s });
  }

  async function save() {
    const capacity = Number(form.capacity);
    const enrolled = Number(form.enrolled);

    if (!form.courseSlug) return setEditErr('اختر الدورة');
    if (!form.mode) return setEditErr('اختر النمط');
    if (!form.trainer.trim()) return setEditErr('اسم المدرب مطلوب');
    if (!form.start) return setEditErr('تاريخ البدء مطلوب');
    if (!form.end) return setEditErr('تاريخ الانتهاء مطلوب');
    if (form.start > form.end) return setEditErr('تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء');
    if (!form.days.trim()) return setEditErr('أيام الدفعة مطلوبة');
    if (!form.platform) return setEditErr('المنصة/الموقع مطلوب');
    if (!Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(enrolled) || enrolled < 0) {
      return setEditErr('السعة يجب أن تكون رقماً صحيحاً أكبر من صفر، وعدد المسجّلين غير سالب');
    }
    if (enrolled > capacity) return setEditErr('عدد المسجّلين لا يمكن أن يتجاوز السعة الكلية');

    const body = {
      courseSlug: form.courseSlug,
      level: form.level,
      mode: form.mode,
      trainer: form.trainer.trim(),
      start: form.start.trim(),
      end: form.end.trim(),
      days: form.days.trim(),
      time24: form.time24Orig && form.time24.trim() === form.time24Orig.slice(0, 5) ? form.time24Orig : (form.time24.trim() || null),
      timeAr: form.timeAr.trim() || null,
      platform: form.platform.trim(),
      capacity,
      enrolled,
      isOpen: form.isOpen
    };

    try {
      if (modal?.mode === 'new') {
        await api('/admin/cohorts', { method: 'POST', body });
        toast('تمت إضافة الدفعة بنجاح');
      } else if (modal?.mode === 'edit') {
        await api(`/admin/cohorts/${modal.cohort.cohortId}`, { method: 'PUT', body });
        toast('حُدّثت بيانات الدفعة');
      }
      setModal(null);
      load();
    } catch (e: any) {
      setEditErr(e.message);
    }
  }

  async function doDelete() {
    if (!deleting) return;
    try {
      await api(`/admin/cohorts/${deleting.cohortId}`, { method: 'DELETE' });
      toast('حُذفت الدفعة');
      setDeleting(null);
      load();
    } catch (e: any) {
      toast(e.message, 'err');
      setDeleting(null);
    }
  }

  async function showOrders(cohortId: number) {
    setOpen(cohortId);
    setOrdersLoading(true);
    try {
      const d = await api<{ orders: Order[] }>(`/admin/orders?cohortId=${cohortId}`);
      setCohortOrders(d.orders);
    } catch (e: any) { toast(e.message, 'err'); }
    finally { setOrdersLoading(false); }
  }

  const orderedSeats = useMemo(() => [...seats].sort((a, b) => {
    const placement = (seat: OperationalCohort) =>
      seat.enrolled >= seat.capacity ? 0 : seat.status === 'running' ? 2 : 1;
    return placement(a) - placement(b) || (a.start ?? '').localeCompare(b.start ?? '');
  }), [seats]);
  const openMeta = open != null ? seats.find(c => c.cohortId === open) : null;
  const tabOf = (s: OperationalCohort): CohortTab => s.status ?? 'open';
  const counts = useMemo(() => {
    const c: Record<CohortTab, number> = { open: 0, running: 0, ended: 0 };
    for (const s of seats) if (!courseF || s.courseSlug === courseF) c[tabOf(s)]++;
    return c;
  }, [seats, courseF]);
  const courseSlugs = useMemo(() => Array.from(new Set(seats.map(s => s.courseSlug).filter(Boolean))) as string[], [seats]);
  const visibleSeats = orderedSeats.filter(s => tabOf(s) === tab && (!courseF || s.courseSlug === courseF));

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isAdmin && (
          <button
            className="ka-btn ka-btn--gold"
            onClick={() => setShowCourseManager(current => !current)}
            aria-expanded={showCourseManager}
          >
            <BookOpen size={15} /> {showCourseManager ? 'إغلاق إدارة الدورات' : 'إضافة / حذف دورة'}
          </button>
          )}
          <button className="ka-btn ka-btn--violet" onClick={openNew}>
            <Plus size={15} /> دفعة جديدة وتحديد المدرب والموعد
          </button>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
        </div>
      </div>
      {isAdmin && showCourseManager && (
        <section
          className="ka-card"
          style={{ marginBottom: 22, padding: 18, borderColor: 'rgba(240, 180, 41, .45)' }}
          aria-label="إدارة الدورات من قسم الدفعات والمقاعد"
        >
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ margin: 0, color: 'var(--gold)', fontSize: 18 }}>إضافة وتعديل وحذف الدورات</h3>
            <p style={{ margin: '6px 0 0', color: 'var(--t3)', fontSize: 13 }}>
              أنشئ الدورة هنا أولاً، ثم اضغط «دفعة جديدة» بالأعلى لتحديد المدرب والمواعيد والسعة.
            </p>
          </div>
          <Courses onCoursesChanged={load} />
        </section>
      )}
      <div className="ka-tabs" role="tablist" aria-label="حالة الدفعات">
        {(['open', 'running', 'ended'] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {TAB_LABEL[t]}<span className="num">{counts[t]}</span>
          </button>
        ))}
        <select className="ka-inline-select" value={courseF} onChange={e => setCourseF(e.target.value)} aria-label="الدورة" style={{ marginInlineStart: 'auto' }}>
          <option value="">كل الدورات</option>
          {courseSlugs.map(slug => <option key={slug} value={slug}>{COURSE_NAMES[slug] ?? slug}</option>)}
        </select>
      </div>
      {loading ? <div className="ka-empty">جارٍ التحميل…</div> : (
        <div className="ka-grid-cards">
          {visibleSeats.map(s => {
            const remaining = s.capacity - s.enrolled;
            const isSoldOut = remaining <= 0;
            const courseLabel = s.courseSlug ? (COURSE_NAMES[s.courseSlug] ?? s.courseSlug) : `دفعة #${s.cohortId}`;
            return (
              <div key={s.cohortId} className="ka-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                    {courseLabel}
                    <span className="num" style={{ color: 'var(--t4)', fontSize: 12, marginInlineStart: 6 }}>#{s.cohortId}</span>
                  </h3>
                  <StatusBadge tone={s.status === 'ended' ? 'gray' : s.status === 'running' ? 'blue' : isSoldOut ? 'gray' : s.isOpen ? 'green' : 'gray'}>
                    {s.status === 'ended' ? 'انتهت' : s.status === 'running' ? 'جارية' : isSoldOut ? 'نفدت المقاعد' : s.isOpen ? 'التسجيل مفتوح' : 'التسجيل مغلق'}
                  </StatusBadge>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--t3)', display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
                  <span>{s.mode ? `${s.mode === 'onsite' ? 'حضوري' : 'أونلاين'} · ${s.start ?? '—'}` : '—'}</span>
                  <span>{s.level === 'advanced' ? 'متقدّم' : 'مبتدئ'}{s.trainer ? ` · ${s.trainer}` : ''}</span>
                  {s.days && <span>{s.days} · {s.timeAr ?? '—'}</span>}
                  <span>
                    السعة <b className="num" style={{ color: 'var(--t1)' }}>{s.capacity}</b> ·
                    المسجّلون <b className="num" style={{ color: 'var(--t1)' }}> {s.enrolled}</b> ·
                    المتبقّي <b className="num" style={{ color: remaining <= 2 ? 'var(--gold)' : '#6FD79B' }}> {remaining}</b>
                  </span>
                  <span className="ka-usage-bar" style={{ width: '100%' }}>
                    <i style={{ width: `${Math.min(100, Math.round((s.enrolled / Math.max(s.capacity, 1)) * 100))}%`, background: remaining <= 0 ? 'var(--red)' : undefined }} />
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={() => showOrders(s.cohortId)}>
                    <Users size={13} /> الطلاب
                  </button>
                  <button className={`ka-toggle-btn${s.isOpen ? ' is-on' : ''}`} onClick={() => toggleOpen(s.cohortId, !s.isOpen)}>
                    {/* The button names the action; the badge above shows the state. */}
                    {s.isOpen ? 'إغلاق التسجيل' : <><Check size={13} style={{ marginInlineEnd: 4 }} /> فتح التسجيل</>}
                  </button>
                  <button className="ka-icon-btn" title="تعديل بيانات الدفعة" onClick={() => openEdit(s)}>
                    <Pencil size={14} />
                  </button>
                  <button className="ka-icon-btn" title="حذف الدفعة" onClick={() => setDeleting(s)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
          {visibleSeats.length === 0 && <div className="ka-empty">لا دفعات {TAB_LABEL[tab]}{courseF ? ' لهذه الدورة' : ''}</div>}
        </div>
      )}

      {open != null && (
        <CohortRoster cohortId={open} courseSlug={openMeta?.courseSlug} onClose={() => setOpen(null)} />
      )}

      {modal && (
        <Modal
          title={modal.mode === 'new' ? 'إضافة دفعة جديدة' : `تعديل الدفعة #${modal.cohort.cohortId}`}
          onClose={() => setModal(null)}
        >
          {editErr && <div className="ka-form-err">{editErr}</div>}

          <div className="ka-grid2">
            <Field label="الدورة التدريبية">
              <select value={form.courseSlug} onChange={e => setForm(f => ({ ...f, courseSlug: e.target.value, mode: '' }))}>
                <option value="">-- اختر الدورة --</option>
                {courses.filter(c => c.status !== 'archived').map(c => (
                  <option key={c.slug} value={c.slug}>{c.nameAr}</option>
                ))}
              </select>
            </Field>

            <Field label="المستوى">
              <select value={form.level} onChange={e => setForm(f => ({ ...f, level: e.target.value }))}>
                <option value="beginner">مبتدئ</option>
                <option value="advanced">متقدم</option>
              </select>
            </Field>
          </div>

          <div className="ka-grid2">
            <Field label="النمط (حضوري / أونلاين)">
              <select value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))} disabled={!form.courseSlug}>
                <option value="">-- اختر النمط --</option>
                {selectedCourse?.onsiteEnabled && <option value="onsite">حضوري</option>}
                {selectedCourse?.liveEnabled && <option value="live">أونلاين (مباشر تفاعلي)</option>}
              </select>
            </Field>

            <Field label="مكان الانعقاد / المنصة">
              <input value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} placeholder="استوديو كاسيت / Zoom / Meet" />
            </Field>
          </div>

          <div className="ka-grid2">
            <Field label="المدرب(ون)">
              <input value={form.trainer} onChange={e => setForm(f => ({ ...f, trainer: e.target.value }))} placeholder="يسار عبده · رنا العزام" />
            </Field>

            <Field label="الأيام">
              <input value={form.days} onChange={e => setForm(f => ({ ...f, days: e.target.value }))} placeholder="السبت والاثنين" />
            </Field>
          </div>

          <div className="ka-grid2">
            <Field label="تاريخ البدء">
              <input type="date" value={form.start} onChange={e => setForm(f => ({ ...f, start: e.target.value }))} />
            </Field>

            <Field label="تاريخ الانتهاء">
              <input type="date" value={form.end} onChange={e => setForm(f => ({ ...f, end: e.target.value }))} />
            </Field>
          </div>

          <div className="ka-grid2">
            <Field label="التوقيت (نصي للزوار)">
              <input value={form.timeAr} onChange={e => setForm(f => ({ ...f, timeAr: e.target.value }))} placeholder="6:00 - 8:00 مساءً" />
            </Field>

            <Field label="التوقيت بصيغة 24 ساعة (لترتيب الجدول)">
              <input type="time" value={form.time24} onChange={e => setForm(f => ({ ...f, time24: e.target.value }))} />
            </Field>
          </div>

          <div className="ka-grid2">
            <Field label="السعة القصوى">
              <input type="number" min={1} value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} />
            </Field>

            <Field label="عدد المسجّلين حالياً">
              <input type="number" min={0} value={form.enrolled} onChange={e => setForm(f => ({ ...f, enrolled: e.target.value }))} />
            </Field>
          </div>

          <div className="ka-checkbox-row" style={{ marginTop: 10 }}>
            <input type="checkbox" id="cOpen" checked={form.isOpen} onChange={e => setForm(f => ({ ...f, isOpen: e.target.checked }))} />
            <label htmlFor="cOpen">التسجيل مفتوح حالياً لهذه الدفعة</label>
          </div>

          <div className="ka-form-actions">
            <button className="ka-btn ka-btn--violet" style={{ flex: 1, justifyContent: 'center' }} onClick={save}>حفظ</button>
            <button className="ka-btn ka-btn--ghost" onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="حذف الدفعة"
          message={`ستختفي الدفعة #${deleting.cohortId} من الموقع ومن اللوحة ويُغلق تسجيلها. لا يمكن حذف دفعة عليها طلبات فعّالة.`}
          confirmLabel="حذف الدفعة" danger
          onConfirm={doDelete} onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
