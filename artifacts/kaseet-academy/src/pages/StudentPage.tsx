/**
 * /student — the student's own page.
 * Not signed in → sign in with a one-time code sent to the email used at checkout.
 * Signed in     → my courses (payment summary + instalments) and my cohort's schedule.
 * Server: artifacts/api-server/src/routes/student.ts
 */
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock, MapPin, Wifi, User, LogOut, CheckCircle2, CircleDashed, ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import SiteFooter from '@/components/SiteFooter';
import StudentSignIn from '@/pages/student/StudentSignIn';

const API = '/api/student';
const GOLD = '#FFC107';
const ON_GOLD = '#0F172A';
const WA_HELP = '962790234483';

type Installment = { seq: number; amountJOD: number | null; amountUSD: number | null; paidAt: string | null; dueAt: string | null };
type Order = {
  id: string; courseSlug: string; courseNameAr: string | null; mode: 'onsite' | 'live' | string; plan: string; status: string;
  currency: 'JOD' | 'USD'; totalJOD: number; paidJOD: number; remainingJOD: number;
  totalUSD: number | null; paidUSD: number | null; remainingUSD: number | null;
  cohort: null | { startDate: string | null; endDate: string | null; daysAr: string | null; time24: string | null; timeAr: string | null; platform: string | null; trainerName: string | null };
  installments: Installment[];
};
type Me = { email: string; firstName: string | null; orders: Order[] };

/* English names for known courses (the database stores Arabic names only). */
const COURSE_EN: Record<string, string> = {
  'voiceover': 'Voice-over & Voice Performance Fundamentals',
  'voiceover-live': 'Voice-over Fundamentals — Live online',
  'voiceover-advanced': 'Advanced Voice-over',
  'presenter': 'Professional Presenting & Digital Media',
  'arabic-language': 'Arabic Language for Media',
  'masar-soti': 'Voice-over & Voice Performance Masterclass',
  'masar-elami': 'Media Masterclass',
  'masterclass-voice': 'Voice-over & Voice Performance Masterclass',
  'masterclass-elam': 'Media Masterclass',
};
const TRAINER_EN: Record<string, string> = {
  'رنا العزام': 'Rana Al-Azzam', 'يسار عبده': 'Yasar Abdo', 'عمر الدرابكة': 'Omar Al-Darabkeh',
};
const DAY_EN: Record<string, string> = {
  'السبت': 'Sat', 'الأحد': 'Sun', 'الاثنين': 'Mon', 'الإثنين': 'Mon', 'الثلاثاء': 'Tue', 'الأربعاء': 'Wed', 'الخميس': 'Thu', 'الجمعة': 'Fri',
};
function daysEn(ar: string | null) {
  if (!ar) return null;
  const found = Object.keys(DAY_EN).filter(d => ar.includes(d)).map(d => DAY_EN[d]);
  return found.length ? [...new Set(found)].join(' & ') : ar;
}
function time12(t24: string | null) {
  if (!t24) return null;
  const parts = t24.match(/\d{1,2}:\d{2}/g);
  if (!parts) return t24;
  return parts.map(p => { const [h, m] = p.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; }).join(' – ');
}
function fmtDate(iso: string | null, en: boolean) {
  if (!iso) return null;
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(en ? 'en-GB' : 'ar-JO-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ── shared styles ─────────────────────────────────────────────── */
const card: React.CSSProperties = {
  background: 'var(--k-card)', border: '1px solid var(--k-card-line)', borderRadius: 'var(--k-radius)',
  boxShadow: '0 10px 30px rgb(var(--k-shadow) / 0.12)',
};
const label: React.CSSProperties = { fontFamily: 'var(--font-ar)', fontSize: 13, color: 'var(--k-mut)', fontWeight: 600 };
const goldBtn: React.CSSProperties = {
  width: '100%', minHeight: 50, border: 0, borderRadius: 12, background: GOLD, color: ON_GOLD,
  fontFamily: 'var(--font-ar)', fontWeight: 800, fontSize: 15.5, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
};

export default function StudentPage() {
  const { tr, isEn } = useLang();
  usePageMeta({ title: { ar: 'صفحتي', en: 'My page' }, description: { ar: 'صفحة الطالب في كاسيت أكاديمي', en: 'Kaseet Academy student page' }, noIndex: true });

  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'error'>('loading');

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/me`, { credentials: 'same-origin', cache: 'no-store' });
      if (r.status === 401) { setState('out'); return; }
      if (!r.ok) throw new Error(String(r.status));
      setMe(await r.json()); setState('in');
    } catch { setState('error'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const logout = async () => {
    await fetch(`${API}/logout`, { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setMe(null); setState('out');
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--k-bg)' }}>
      <main id="main" style={{ maxWidth: state === 'out' ? 1120 : 880, margin: '0 auto', padding: state === 'out' ? '104px 16px 64px' : '120px 20px 80px' }}>
        {state === 'loading' && <p style={{ ...label, textAlign: 'center', padding: 60 }}>{tr('جارٍ التحميل…', 'Loading…')}</p>}
        {state === 'error' && (
          <div style={{ ...card, padding: 28, textAlign: 'center' }}>
            <p style={{ fontFamily: 'var(--font-ar)', color: 'var(--k-strong)', margin: '0 0 16px' }}>{tr('تعذّر تحميل الصفحة. تحقّق من الاتصال وحاول مجدداً.', "We couldn't load this page. Check your connection and try again.")}</p>
            <button style={{ ...goldBtn, width: 'auto', padding: '0 28px' }} onClick={() => { setState('loading'); load(); }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </div>
        )}
        {state === 'out' && <StudentSignIn onDone={() => { setState('loading'); load(); }} />}
        {state === 'in' && me && <Dashboard me={me} isEn={isEn} onLogout={logout} />}
      </main>
      <SiteFooter />
    </div>
  );
}

/* ── Dashboard ───────────────────────────────────────────────── */
function Dashboard({ me, isEn, onLogout }: { me: Me; isEn: boolean; onLogout: () => void }) {
  const { tr } = useLang();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const upcoming = me.orders.filter(o => !o.cohort?.endDate || o.cohort.endDate >= today);
  const past = me.orders.filter(o => o.cohort?.endDate && o.cohort.endDate < today);
  const Fwd = isEn ? ArrowRight : ArrowLeft;

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 28 }}>
        <div>
          <p style={{ ...label, margin: '0 0 6px' }}>{tr('صفحتي', 'My page')}</p>
          <h1 style={{ fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 'clamp(24px,4vw,34px)', color: 'var(--k-strong)', margin: 0 }}>
            {me.firstName ? tr(<>أهلاً <bdi>{me.firstName}</bdi></>, <>Hi <bdi>{me.firstName}</bdi></>) : tr('أهلاً بك', 'Welcome')}
          </h1>
          <p dir="ltr" style={{ fontFamily: 'Poppins, sans-serif', fontSize: 13, color: 'var(--k-mut)', margin: '6px 0 0', textAlign: 'start' }}>{me.email}</p>
        </div>
        <button onClick={onLogout} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 999, border: '1px solid rgb(var(--k-w) / 0.16)', background: 'transparent', color: 'var(--k-lt)', fontFamily: 'var(--font-ar)', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>
          <LogOut size={15} /> {tr('تسجيل الخروج', 'Sign out')}
        </button>
      </div>

      {me.orders.length === 0 && (
        <div style={{ ...card, padding: 28 }}>
          <p style={{ fontFamily: 'var(--font-ar)', color: 'var(--k-strong)', margin: '0 0 16px', lineHeight: 1.8 }}>
            {tr('لا توجد دورات مسجّلة بهذا البريد حالياً.', 'There are no courses on this email yet.')}
          </p>
          <a href="/" style={{ ...goldBtn, width: 'auto', padding: '0 24px', textDecoration: 'none' }}>{tr('تصفّح الدورات', 'Browse courses')} <Fwd size={16} /></a>
        </div>
      )}

      {upcoming.length > 0 && <SectionTitle text={tr('دوراتي', 'My courses')} />}
      <div style={{ display: 'grid', gap: 18 }}>
        {upcoming.map(o => <OrderCard key={o.id} o={o} isEn={isEn} />)}
      </div>

      {past.length > 0 && <>
        <SectionTitle text={tr('دورات أنهيتها', 'Completed courses')} />
        <div style={{ display: 'grid', gap: 18, opacity: 0.85 }}>
          {past.map(o => <OrderCard key={o.id} o={o} isEn={isEn} />)}
        </div>
      </>}

      <div style={{ ...card, padding: '18px 20px', marginTop: 28, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <MessageCircle size={20} color="#25D366" />
        <p style={{ fontFamily: 'var(--font-ar)', fontSize: 14, color: 'var(--k-lt)', margin: 0, flex: '1 1 220px' }}>
          {tr('عندك سؤال عن دورتك أو دفعتك؟ فريقنا على واتساب.', 'A question about your course or payment? Our team is on WhatsApp.')}
        </p>
        <a href={`https://wa.me/${WA_HELP}`} target="_blank" rel="noopener noreferrer" style={{ fontFamily: 'var(--font-ar)', fontWeight: 800, fontSize: 14, color: 'var(--k-teal-t)', textDecoration: 'none' }}>
          {tr('تواصل معنا', 'Contact us')}
        </a>
      </div>
    </>
  );
}

function SectionTitle({ text }: { text: string }) {
  return <h2 style={{ fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 20, color: 'var(--k-strong)', margin: '30px 0 14px' }}>{text}</h2>;
}

function money(n: number | null | undefined, cur: 'JOD' | 'USD', isEn: boolean) {
  if (n == null) return '—';
  const v = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return cur === 'USD' ? `$${v}` : isEn ? `${v} JOD` : `${v} د.أ`;
}

function OrderCard({ o, isEn }: { o: Order; isEn: boolean }) {
  const { tr } = useLang();
  const usd = o.currency === 'USD';
  const total = usd ? o.totalUSD : o.totalJOD;
  const paid = usd ? o.paidUSD : o.paidJOD;
  const remaining = usd ? o.remainingUSD : o.remainingJOD;
  const pct = total ? Math.min(100, Math.round(((paid ?? 0) / total) * 100)) : 0;
  const fullyPaid = (remaining ?? 0) <= 0;
  const c = o.cohort;
  const name = isEn ? (COURSE_EN[o.courseSlug] ?? o.courseNameAr ?? o.courseSlug) : (o.courseNameAr ?? o.courseSlug);
  const online = o.mode === 'live';
  const platform = c?.platform ? (isEn ? (c.platform.includes('كاسيت') ? 'Kaseet Studio, Amman' : online ? 'Live online' : c.platform) : c.platform) : null;

  return (
    <article style={{ ...card, padding: '22px 22px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 11px', borderRadius: 999, background: 'color-mix(in srgb, var(--k-teal) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--k-teal) 38%, transparent)', color: 'var(--k-teal-t)', fontFamily: 'var(--font-ar)', fontSize: 12, fontWeight: 700 }}>
            {online ? <Wifi size={12} /> : <MapPin size={12} />} {online ? tr('أونلاين مباشر', 'Live online') : tr('حضوري', 'In person')}
          </span>
          <h3 style={{ fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 19, color: 'var(--k-strong)', margin: '10px 0 0', lineHeight: 1.4 }}>{name}</h3>
        </div>
        <span dir="ltr" style={{ fontFamily: 'Poppins, sans-serif', fontSize: 11.5, color: 'var(--k-mut)' }}>{o.id}</span>
      </div>

      {/* Schedule */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginTop: 18 }}>
        <Fact icon={<CalendarDays size={16} />} k={tr('البداية', 'Starts')} v={c?.startDate ? fmtDate(c.startDate, isEn) : tr('يُعلن قريباً', 'To be announced')} />
        <Fact icon={<CalendarDays size={16} />} k={tr('النهاية', 'Ends')} v={c?.endDate ? fmtDate(c.endDate, isEn) : '—'} />
        <Fact icon={<Clock size={16} />} k={tr('الأيام والوقت', 'Days & time')}
          v={c ? [isEn ? daysEn(c.daysAr) : c.daysAr, isEn ? time12(c.time24) : (c.timeAr ?? c.time24)].filter(Boolean).join(isEn ? ' · ' : ' · ') || '—' : '—'} />
        <Fact icon={online ? <Wifi size={16} /> : <MapPin size={16} />} k={online ? tr('المنصة', 'Platform') : tr('المكان', 'Place')} v={platform ?? '—'} />
        {c?.trainerName && <Fact icon={<User size={16} />} k={tr('المدرّب', 'Trainer')} v={isEn ? (TRAINER_EN[c.trainerName.replace(/^د\.\s*/, '')] ?? c.trainerName) : c.trainerName} />}
      </div>

      {/* Payment */}
      <div style={{ marginTop: 20, padding: '16px 16px 14px', borderRadius: 14, background: 'rgb(var(--k-w) / 0.035)', border: '1px solid rgb(var(--k-w) / 0.07)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-ar)', fontWeight: 800, fontSize: 14.5, color: 'var(--k-strong)' }}>{tr('الدفعات', 'Payments')}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-ar)', fontSize: 12.5, fontWeight: 700, color: fullyPaid ? '#16A34A' : 'var(--k-honey-t)' }}>
            {fullyPaid ? <CheckCircle2 size={14} /> : <CircleDashed size={14} />}
            {fullyPaid ? tr('مدفوع بالكامل', 'Paid in full') : tr(`متبقٍّ ${money(remaining, o.currency, false)}`, `${money(remaining, o.currency, true)} left to pay`)}
          </span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: 'rgb(var(--k-w) / 0.08)', overflow: 'hidden', margin: '12px 0 10px' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--k-teal)', borderRadius: 99 }} />
        </div>
        <p style={{ fontFamily: 'var(--font-ar)', fontSize: 13, color: 'var(--k-lt)', margin: 0 }}>
          {tr(`دفعت ${money(paid, o.currency, false)} من ${money(total, o.currency, false)}`, `You've paid ${money(paid, o.currency, true)} of ${money(total, o.currency, true)}`)}
        </p>
        {o.installments.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0', display: 'grid', gap: 6 }}>
            {o.installments.map(i => {
              const amt = usd ? i.amountUSD : i.amountJOD;
              return (
                <li key={i.seq} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontFamily: 'var(--font-ar)', fontSize: 13, color: 'var(--k-lt)' }}>
                  <span>{tr(`الدفعة ${i.seq}`, `Payment ${i.seq}`)} · <b style={{ color: 'var(--k-strong)' }}>{money(amt, o.currency, isEn)}</b></span>
                  <span style={{ color: i.paidAt ? '#16A34A' : 'var(--k-mut)', fontWeight: 600 }}>
                    {i.paidAt ? tr(`مدفوعة · ${fmtDate(i.paidAt, false)}`, `Paid · ${fmtDate(i.paidAt, true)}`)
                      : i.dueAt ? tr(`مستحقة ${fmtDate(i.dueAt, false)}`, `Due ${fmtDate(i.dueAt, true)}`) : tr('غير مدفوعة', 'Not paid yet')}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </article>
  );
}

function Fact({ icon, k, v }: { icon: React.ReactNode; k: string; v: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span style={{ color: 'var(--k-teal-t)', marginTop: 2, flexShrink: 0 }}>{icon}</span>
      <div>
        <div style={{ fontFamily: 'var(--font-ar)', fontSize: 12, color: 'var(--k-mut)', fontWeight: 600 }}>{k}</div>
        <div style={{ fontFamily: 'var(--font-ar)', fontSize: 14, color: 'var(--k-strong)', fontWeight: 700, marginTop: 2, lineHeight: 1.5 }}>{v}</div>
      </div>
    </div>
  );
}
