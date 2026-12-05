import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Info, ChevronRight, Lock, Check, ChevronDown, Tag, CheckCircle2, X, ShieldCheck, Loader2, Video, MapPin, CalendarDays, Clock, UserRound } from 'lucide-react';
import KaseetLoader from '@/components/KaseetLoader';
import LocalPrice from '@/components/LocalPrice';
import './CheckoutPage.css';
import { useCoursePricing } from '@/hooks/useCoursePricing';
import { MASTERCLASS_PAGES, voiceMasterclassAmounts } from '@/lib/masterclassCheckout';

// ─── Types ────────────────────────────────────────────────
type Mode = 'onsite' | 'live';
type Plan = 'full' | 'deposit';

interface Cohort {
  id: number; course: string; mode: Mode; status: string;
  trainer: string; start: string; start_ar: string; days: string;
  time_ar: string; platform: string; capacity: number;
  enrolled: number; remaining: number;
  isOpen?: boolean;
  track?: 'documentary' | 'dubbing' | 'ivr-ads';
}

interface LiveCohort {
  cohortId: number; courseSlug: string; mode: Mode; status: string;
  trainer: string; start: string; days: string; timeAr: string | null;
  platform: string; capacity: number; enrolled: number; remaining: number;
  isOpen: boolean; trackSlug?: Cohort['track'] | null;
}

function useCheckoutCohorts() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/cohorts/seats', {
          cache: 'no-store', signal: controller.signal,
        });
        if (!response.ok) throw new Error('Cohorts unavailable');
        const data = await response.json() as { seats: LiveCohort[] };
        if (!Array.isArray(data.seats)) throw new Error('Invalid cohorts response');
        setCohorts(data.seats.map(seat => ({
          id: seat.cohortId, course: seat.courseSlug, mode: seat.mode,
          status: seat.status, trainer: seat.trainer, start: seat.start,
          start_ar: seat.start
            ? new Date(`${seat.start}T12:00:00`).toLocaleDateString('ar-JO-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })
            : '',
          days: seat.days, time_ar: seat.timeAr ?? '', platform: seat.platform,
          capacity: seat.capacity, enrolled: seat.enrolled, remaining: seat.remaining,
          isOpen: seat.isOpen, track: seat.trackSlug ?? undefined,
        })));
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return { cohorts, loading, error };
}

const COURSE_NAMES: Record<string, string> = {
  voiceover:           'أساسيات التعليق والأداء الصوتي',
  'voiceover-basics':  'أساسيات التعليق والأداء الصوتي',
  'voiceover-advanced': 'التعليق الصوتي · المسار المتقدّم',
  presenter:           'الدورة المكثّفة: المذيع المحترف',
  'public-speaking':   'فن الخطابة والإلقاء الجماهيري المؤثّر',
  'arabic-language':   'تمكين اللغة العربية وفنون التحرير اللغوي',
  'masar-soti':        'ماستركلاس التعليق والأداء الصوتي',
  'masar-elami':       'ماستركلاس الإعلام المتكامل',
  'masar-khataba':     'ماستركلاس الخطابة',
};

const DEPOSIT_JOD = 50;
const DEPOSIT_USD_LIVE = 70; // masterclass online deposit — must match checkout.ts DEPOSIT_USD_LIVE
const FX_USD = 1.41;

function jodToUSD(jod: number) { return Math.ceil(jod * FX_USD); }
function splitInstallments(total: number): [number, number, number] {
  const rest = total - DEPOSIT_JOD;
  const each = Math.round(rest / 2);
  return [DEPOSIT_JOD, each, rest - each];
}

// ─── Phone: country dial-code list ───────────────────────
// Arab countries first, then international
const DIAL_COUNTRIES = [
  { code: '962', flag: '🇯🇴', label: 'الأردن',          min: 9,  max: 9  },
  { code: '966', flag: '🇸🇦', label: 'السعودية',        min: 9,  max: 9  },
  { code: '971', flag: '🇦🇪', label: 'الإمارات',        min: 9,  max: 9  },
  { code: '965', flag: '🇰🇼', label: 'الكويت',          min: 8,  max: 8  },
  { code: '974', flag: '🇶🇦', label: 'قطر',             min: 8,  max: 8  },
  { code: '973', flag: '🇧🇭', label: 'البحرين',         min: 8,  max: 8  },
  { code: '968', flag: '🇴🇲', label: 'عُمان',           min: 8,  max: 8  },
  { code: '20',  flag: '🇪🇬', label: 'مصر',             min: 10, max: 10 },
  { code: '963', flag: '🇸🇾', label: 'سوريا',           min: 9,  max: 9  },
  { code: '961', flag: '🇱🇧', label: 'لبنان',           min: 7,  max: 8  },
  { code: '970', flag: '🇵🇸', label: 'فلسطين',          min: 9,  max: 9  },
  { code: '964', flag: '🇮🇶', label: 'العراق',          min: 10, max: 10 },
  { code: '967', flag: '🇾🇪', label: 'اليمن',           min: 9,  max: 9  },
  { code: '218', flag: '🇱🇾', label: 'ليبيا',           min: 9,  max: 10 },
  { code: '212', flag: '🇲🇦', label: 'المغرب',          min: 9,  max: 9  },
  { code: '213', flag: '🇩🇿', label: 'الجزائر',         min: 9,  max: 9  },
  { code: '216', flag: '🇹🇳', label: 'تونس',            min: 8,  max: 8  },
  { code: '249', flag: '🇸🇩', label: 'السودان',         min: 9,  max: 9  },
  { code: '252', flag: '🇸🇴', label: 'الصومال',         min: 8,  max: 9  },
  null, // separator
  { code: '1',   flag: '🇺🇸', label: 'الولايات المتحدة', min: 10, max: 10 },
  { code: '44',  flag: '🇬🇧', label: 'المملكة المتحدة', min: 10, max: 10 },
  { code: '49',  flag: '🇩🇪', label: 'ألمانيا',         min: 9,  max: 11 },
  { code: '33',  flag: '🇫🇷', label: 'فرنسا',           min: 9,  max: 9  },
  { code: '90',  flag: '🇹🇷', label: 'تركيا',           min: 10, max: 10 },
  { code: '98',  flag: '🇮🇷', label: 'إيران',           min: 10, max: 10 },
  { code: '92',  flag: '🇵🇰', label: 'باكستان',         min: 10, max: 10 },
  { code: '91',  flag: '🇮🇳', label: 'الهند',           min: 10, max: 10 },
  { code: '61',  flag: '🇦🇺', label: 'أستراليا',        min: 9,  max: 9  },
  { code: '1',   flag: '🇨🇦', label: 'كندا',            min: 10, max: 10 },
] as const;

type DialCountry = Exclude<typeof DIAL_COUNTRIES[number], null>;

/** Drop leading zero from local number, prepend country code → E.164 without + */
function buildPhone(dialCode: string, local: string): string {
  const digits = local.replace(/\D/g, '').replace(/^0+/, '');
  return `${dialCode}${digits}`;
}

function validatePhone(dialCode: string, local: string): string | null {
  const digits = local.replace(/\D/g, '').replace(/^0+/, '');
  const entry = DIAL_COUNTRIES.find(c => c && c.code === dialCode) as DialCountry | undefined;
  if (!entry) return 'اختر رمز الدولة';
  if (digits.length < entry.min) return `رقم الهاتف قصير، المطلوب ${entry.min} أرقام على الأقل`;
  if (digits.length > entry.max) return `رقم الهاتف طويل، الحدّ الأقصى ${entry.max} أرقام`;
  return null;
}

const API = '/api';

// ─── Helpers ──────────────────────────────────────────────
function useQuery() {
  // Wouter's useLocation returns only the path; query string lives in window.location.search
  return new URLSearchParams(window.location.search);
}

// ─── Main Component ───────────────────────────────────────
export default function CheckoutPage() {
  const query = useQuery();
  const courseSlug = query.get('course') ?? '';
  const cohortIdParam = parseInt(query.get('cohort') ?? '0', 10);
  const modeParam = (query.get('mode') ?? 'live') as Mode;
  const trackParam = query.get('track');
  const planParam = query.get('plan');
  const isMasterclass = courseSlug in MASTERCLASS_PAGES;
  const backHref = MASTERCLASS_PAGES[courseSlug] ?? `/courses/${encodeURIComponent(courseSlug || 'voiceover')}`;

  const [, navigate] = useLocation();
  const [plan, setPlan] = useState<Plan>(
    planParam === 'full' || planParam === 'deposit' ? planParam : (modeParam === 'live' && !isMasterclass ? 'full' : 'deposit'),
  );
  const [fullName, setFullName] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const [showDiscount, setShowDiscount] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [dialCode,  setDialCode]  = useState('962'); // Jordan default
  const [localPhone, setLocalPhone] = useState('');

  // ── Discount code ─────────────────────────────────────────
  const [discountInput,  setDiscountInput]  = useState('');
  const [discountCode,   setDiscountCode]   = useState(''); // validated & applied
  const [discountLabel,  setDiscountLabel]  = useState(''); // human-readable savings
  const [discountChecking, setDiscountChecking] = useState(false);
  const [discountErr,    setDiscountErr]    = useState('');
  const [discountedTotalUSD, setDiscountedTotalUSD] = useState<number | null>(null);
  const [discountedTotalJOD, setDiscountedTotalJOD] = useState<number | null>(null);
  const discountInputRef = useRef<HTMLInputElement>(null);

  // ── Live prices from DB ───────────────────────────────────
  const { pricing: apiPricing, loading: pricingLoading } = useCoursePricing(courseSlug);

  const { cohorts, loading: cohortsLoading, error: cohortsError } = useCheckoutCohorts();
  const cohortCourseSlug = ['voiceover-basics', 'voiceover-advanced'].includes(courseSlug) ? 'voiceover' : courseSlug;
  const cohort = cohorts.find(
    (c) => c.id === cohortIdParam && c.course === cohortCourseSlug && c.mode === modeParam && (!trackParam || c.track === trackParam),
  );
  const courseName = COURSE_NAMES[courseSlug] ?? courseSlug;
  const cohortBookable = Boolean(
    cohort && cohort.status === 'open' && cohort.remaining > 0 && cohort.isOpen !== false,
  );

  // Reset discount when plan or mode changes
  useEffect(() => {
    setDiscountCode(''); setDiscountLabel(''); setDiscountErr('');
    setDiscountedTotalUSD(null); setDiscountedTotalJOD(null); setDiscountInput('');
  }, [courseSlug === 'masar-soti' ? null : plan, modeParam]);

  // ── Mode validity check — mirrors server-side guard in checkout.ts ──
  const isLive = modeParam === 'live';
  const modeAvailable = apiPricing
    ? isLive
      ? apiPricing.liveEnabled && apiPricing.livePriceUSD !== null
      : apiPricing.onsiteEnabled && apiPricing.onsitePriceJOD !== null
    : true; // unknown until loaded — let the loading gate handle it

  if (pricingLoading || cohortsLoading) return (
    <main className="co"><div className="co-state" role="status" aria-label="جارٍ التحميل"><KaseetLoader width={110} /></div></main>
  );

  if (cohortsError || !cohort || !cohortBookable || !apiPricing || !modeAvailable || (courseSlug === 'voiceover-advanced' && !trackParam)) return (
    <main className="co">
      <div className="co-state" role="alert">
        <div>
          <h1>تعذّر فتح الحجز</h1>
          <p>
            {cohortsError || !apiPricing
              ? 'تعذّر تحميل بيانات الحجز. يرجى إعادة المحاولة.'
              : 'الشعبة المختارة غير متاحة للحجز حالياً. يرجى العودة إلى الدورة واختيار شعبة متاحة.'}
          </p>
          <div className="co-state-actions">
            <button type="button" className="co-pay" onClick={() => window.location.reload()}>إعادة المحاولة</button>
            <button type="button" className="co-btn-ghost" onClick={() => navigate(backHref)}>العودة إلى الدورة</button>
          </div>
        </div>
      </div>
    </main>
  );

  // ── Amounts (from live DB prices, mode already validated above) ──
  const totalJOD = apiPricing.onsitePriceJOD ?? 0;
  const totalUSD = apiPricing.livePriceUSD ?? 0;
  const [dep, inst2, inst3] = splitInstallments(totalJOD);

  // Apply discount if validated
  const effectiveTotalJOD = discountedTotalJOD ?? totalJOD;
  const effectiveTotalUSD = discountedTotalUSD ?? totalUSD;

  // Voice masterclass: one USD plan for both modes (thirds, or full minus $50), no discount codes.
  const vmList = discountedTotalUSD ?? totalUSD; // after a masterclass code, if any
  const vm = courseSlug === 'masar-soti' ? voiceMasterclassAmounts(vmList) : null;
  const codeSavedUSD = vm && discountCode ? totalUSD - vmList : 0;
  // Other masterclasses online: $70 now + two instalments, like the API.
  const liveDeposit = isLive && isMasterclass && !vm;
  const usd = isLive || Boolean(vm);
  const showPlans = !isLive || isMasterclass;
  const nowJOD = usd ? 0 : plan === 'full' ? effectiveTotalJOD : dep;
  const nowUSD = vm
    ? (plan === 'full' ? vm.full : vm.deposit)
    : isLive ? (liveDeposit && plan === 'deposit' ? DEPOSIT_USD_LIVE : effectiveTotalUSD) : jodToUSD(nowJOD);
  const showFxNotice = !usd; // JOD prices need FX disclosure

  // ── Discount: validate via a dry-run POST ─────────────────
  async function applyDiscount() {
    const code = discountInput.trim().toUpperCase();
    if (!code) return;
    setDiscountChecking(true); setDiscountErr('');
    try {
      const resp = await fetch(`${API}/checkout/validate-discount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code, courseSlug, mode: modeParam }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setDiscountErr(data.error ?? 'الكود غير صالح');
        setDiscountCode(''); setDiscountLabel('');
        setDiscountedTotalUSD(null); setDiscountedTotalJOD(null);
      } else {
        setDiscountCode(code);
        setDiscountedTotalUSD(data.totalUSD ?? null);
        setDiscountedTotalJOD(data.totalJOD ?? null);
        setDiscountLabel(data.label ?? '');
        setDiscountErr('');
      }
    } catch {
      setDiscountErr('تعذّر التحقق من الكود، حاول مجدداً');
    }
    setDiscountChecking(false);
  }

  function removeDiscount() {
    setDiscountCode(''); setDiscountLabel(''); setDiscountErr('');
    setDiscountedTotalUSD(null); setDiscountedTotalJOD(null); setDiscountInput('');
  }

  // ── Submit ────────────────────────────────────────────────
  // One screen, two questions (name + WhatsApp number). Stripe's hosted page
  // collects the email and card, or Apple Pay / Google Pay do it in one tap.
  async function handlePay() {
    // The cohort can disappear if the page state refreshes while the form is open.
    if (!cohort) {
      setError('تعذر العثور على الشعبة المختارة. يرجى العودة واختيار شعبة أخرى.');
      return;
    }
    const selectedCohort = cohort;
    const name = fullName.trim().replace(/\s+/g, ' ');
    if (name.length < 2) { setError('اكتب اسمك'); nameRef.current?.focus(); return; }
    const phoneErr = validatePhone(dialCode, localPhone);
    if (phoneErr) { setError(phoneErr); return; }
    const [firstName, ...rest] = name.split(' ');
    const dial = DIAL_COUNTRIES.find(c => c && c.code === dialCode) as DialCountry | undefined;
    const custToSend = {
      firstName,
      lastName: rest.join(' '),
      phone: buildPhone(dialCode, localPhone),
      country: dial?.label ?? '',
    };
    setLoading(true);
    setError('');
    try {
      const resp = await fetch(`${API}/checkout/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          cohortId: selectedCohort.id,
          courseSlug,
          mode: modeParam,
          plan,
          cohortCapacity: selectedCohort.capacity,
          cohortEnrolled: selectedCohort.enrolled,
          cohortStartAr: selectedCohort.start_ar,
          cohortDays: selectedCohort.days,
          cohortTimeAr: selectedCohort.time_ar,
          cohortTrainer: selectedCohort.trainer,
          cohortPlatform: selectedCohort.platform,
          trackSlug: selectedCohort.track,
          customer: custToSend,
          ...(discountCode ? { discountCode } : {}),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        if (data.error === 'CAP_REACHED') {
          setError('للأسف نفدت مقاعد هذه الدفعة. جرّب دفعة أخرى.');
        } else {
          setError(data.error ?? 'حدث خطأ، حاول مجدداً');
        }
        setLoading(false);
        return;
      }
      // Redirect to Stripe
      window.location.href = data.url;
    } catch {
      setError('تعذّر الاتصال بالخادم، تحقّق من الإنترنت وأعد المحاولة');
      setLoading(false);
    }
  }

  const isDeposit = showPlans && plan === 'deposit';
  const dueTodayLabel = usd ? `$${nowUSD}` : `${nowJOD} د.أ`;
  const payAmount = <bdi dir="ltr">${nowUSD}</bdi>;
  const totalBefore = usd ? totalUSD : totalJOD;
  const totalAfter = vm ? (plan === 'full' ? vm.full : vmList) : usd ? effectiveTotalUSD : effectiveTotalJOD;
  const saved = (discountCode || vm) && totalBefore !== totalAfter ? totalBefore - totalAfter : 0;
  const fullPaySaved = vm && plan === 'full' ? vm.saving : 0;
  const money = (n: number) => (usd ? `$${n}` : `${n} د.أ`);
  // What's left after today's payment, split in two instalments.
  const laterTotal = isDeposit ? (usd ? totalAfter - nowUSD : inst2 + inst3) : 0;
  const plans = vm
    ? { dep: { title: 'قسّط على 3 دفعات', price: `$${vm.deposit}`, sub: `اليوم، والباقي $${vm.remaining} على دفعتين` },
        full: { title: 'ادفع كاملاً', price: `$${vm.full}`, sub: `بدلاً من $${totalUSD}` } }
    : liveDeposit
      ? { dep: { title: 'احجز بعربون', price: `$${DEPOSIT_USD_LIVE}`, sub: `والباقي $${effectiveTotalUSD - DEPOSIT_USD_LIVE} على دفعتين` },
          full: { title: 'ادفع كاملاً', price: `$${effectiveTotalUSD}`, sub: 'دفعة واحدة' } }
      : { dep: { title: 'احجز بعربون', price: `${dep} د.أ`, sub: `والباقي ${effectiveTotalJOD - dep} د.أ لاحقاً` },
          full: { title: 'ادفع كاملاً', price: `${effectiveTotalJOD} د.أ`, sub: saved ? `بدلاً من ${totalJOD} د.أ` : 'دفعة واحدة' } };
  const phoneInvalid = Boolean(error) && /رقم|الهاتف|رمز/.test(error);
  const nameInvalid = error === 'اكتب اسمك';

  return (
    <main className="co">
      <div className="co-wrap">
        <div className="co-top">
          <button type="button" className="co-back" onClick={() => navigate(backHref)}>
            <ChevronRight size={18} /> العودة للدورة
          </button>
          <span className="co-secure"><ShieldCheck size={15} /> دفع آمن ومشفّر</span>
        </div>

        <ol className="co-steps" aria-label="خطوات الحجز">
          <li data-state="done"><span><Check size={12} strokeWidth={3.5} /></span> اخترت الدفعة</li>
          <li data-state="current"><span>2</span> بياناتك</li>
          <li><span>3</span> الدفع الآمن</li>
        </ol>
        <header className="co-head">
          <h1>إتمام الحجز</h1>
          <p>دقيقة واحدة: اسمك ورقم واتساب، ثم تدفع بالبطاقة أو Apple Pay أو Google Pay.</p>
        </header>

        <div className="co-grid">
          {/* ── Form ─────────────────────────────────────── */}
          <form
            className="co-card"
            noValidate
            onSubmit={e => { e.preventDefault(); if (!loading) handlePay(); }}
          >
            {showPlans && (
              <section className="co-section" aria-labelledby="co-plan-h">
                <h2 id="co-plan-h"><span className="co-num">1</span> طريقة الدفع</h2>
                <div className="co-plans" role="radiogroup" aria-labelledby="co-plan-h">
                  <PlanChoice
                    selected={plan === 'deposit'} onSelect={() => setPlan('deposit')}
                    title={plans.dep.title} price={plans.dep.price} sub={plans.dep.sub} badge="الأكثر اختياراً"
                  />
                  <PlanChoice
                    selected={plan === 'full'} onSelect={() => setPlan('full')}
                    title={plans.full.title} price={plans.full.price} sub={plans.full.sub} badge={vm ? `وفّر $${vm.saving}` : undefined}
                  />
                </div>
              </section>
            )}

            <section className="co-section" aria-labelledby="co-you-h">
              <h2 id="co-you-h">{showPlans && <span className="co-num">2</span>} بياناتك</h2>
              <div className="co-field">
                <label className="co-label" htmlFor="co-name">الاسم الكامل</label>
                <input
                  id="co-name" ref={nameRef} className="co-input" value={fullName}
                  autoComplete="name" enterKeyHint="next" aria-invalid={nameInvalid}
                  onChange={e => { setFullName(e.target.value); setError(''); }}
                  placeholder="مثال: محمد الأحمد"
                />
              </div>
              <PhoneField
                dialCode={dialCode}
                localPhone={localPhone}
                invalid={phoneInvalid}
                onDialChange={setDialCode}
                onLocalChange={v => { setLocalPhone(v); setError(''); }}
              />
            </section>

            <div style={{ marginTop: 18 }}>
              {discountCode ? (
                <div className="co-applied">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <CheckCircle2 size={18} color="#15803D" />
                    <div>
                      <b>تم تطبيق الكود {discountCode}</b>
                      {discountLabel && <small>{discountLabel}</small>}
                    </div>
                  </div>
                  <button type="button" className="co-icon-btn" onClick={removeDiscount} aria-label="إزالة كود الخصم"><X size={16} /></button>
                </div>
              ) : showDiscount ? (
                <div>
                  <div className="co-discount">
                    <input
                      ref={discountInputRef} className="co-input" value={discountInput} autoFocus
                      aria-label="كود الخصم" placeholder="كود الخصم" aria-invalid={Boolean(discountErr)}
                      onChange={e => { setDiscountInput(e.target.value.toUpperCase()); setDiscountErr(''); }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyDiscount(); } }}
                    />
                    <button type="button" className="co-btn-sec" onClick={applyDiscount} disabled={discountChecking || !discountInput.trim()}>
                      {discountChecking ? <Loader2 size={16} className="co-spin" /> : 'تطبيق'}
                    </button>
                  </div>
                  {discountErr && <p className="co-err">{discountErr}</p>}
                </div>
              ) : (
                <button type="button" className="co-link" onClick={() => setShowDiscount(true)}>
                  <Tag size={14} /> عندك كود خصم؟
                </button>
              )}
            </div>

            {error && (
              <div className="co-alert" role="alert"><Info size={18} style={{ flexShrink: 0, marginTop: 1 }} /> {error}</div>
            )}

            <div className="co-pay-area">
              <button type="submit" className="co-pay" disabled={loading}>
                {loading
                  ? <><Loader2 size={20} className="co-spin" /> جارٍ فتح صفحة الدفع…</>
                  : <><Lock size={18} strokeWidth={2.6} /> {isDeposit ? <>احجز مقعدك وادفع {payAmount}</> : <>ادفع {payAmount} بأمان</>}</>}
              </button>
              <div className="co-methods" aria-label="طرق الدفع المتاحة">
                <span className="co-method">Apple Pay</span>
                <span className="co-method">Google Pay</span>
                <span className="co-method">Visa · Mastercard</span>
              </div>
              <p className="co-fine">
                تنتقل لصفحة الدفع الآمنة من <strong>Stripe</strong>، وفيها تكتب بريدك لاستلام الإيصال.
                {showFxNotice && <><br />يُحصَّل المبلغ بالدولار ({payAmount}) وقد يضيف بنكك 2–3% عمولة تحويل.</>}
              </p>
            </div>
          </form>

          {/* ── Order summary ───────────────────────────── */}
          <aside className="co-summary" aria-label="ملخّص الطلب">
            <div className="co-sum">
              <span className="co-chip">{isLive ? <Video size={13} /> : <MapPin size={13} />} {isLive ? 'أونلاين — مباشر تفاعلي' : 'حضوري في استوديو كاسيت'}</span>
              <h2>{courseName}</h2>
              <ul className="co-meta">
                <li><CalendarDays size={16} /> تبدأ {cohort.start_ar} · {cohort.days}</li>
                {cohort.time_ar && <li><Clock size={16} /> {cohort.time_ar}</li>}
                <li><UserRound size={16} /> {cohort.trainer}</li>
                {cohort.platform && <li>{isLive ? <Video size={16} /> : <MapPin size={16} />} {cohort.platform}</li>}
              </ul>
              {cohort.remaining <= 5 && (
                <span className="co-seats">{cohort.remaining === 1 ? 'بقي مقعد واحد' : `بقي ${cohort.remaining} مقاعد`}</span>
              )}

              <div className="co-lines" data-plain={!saved && !isDeposit ? "" : undefined}>
                <div className="co-line"><span>{isMasterclass ? 'سعر الماستركلاس' : 'سعر الدورة'}</span>{saved ? <s>{money(totalBefore)}</s> : <span>{money(totalBefore)}</span>}</div>
                {vm ? (
                  <>
                    {codeSavedUSD > 0 && <div className="co-line co-line--save"><span>خصم {discountCode}</span><span>−{money(codeSavedUSD)}</span></div>}
                    {fullPaySaved > 0 && <div className="co-line co-line--save"><span>خصم الدفع الكامل</span><span>−{money(fullPaySaved)}</span></div>}
                  </>
                ) : saved > 0 && <div className="co-line co-line--save"><span>{discountCode ? `خصم ${discountCode}` : 'خصم الدفع الكامل'}</span><span>−{money(saved)}</span></div>}
                {isDeposit && <div className="co-line"><span>يُدفع لاحقاً على دفعتين</span><span>{money(laterTotal)}</span></div>}
              </div>
              <div className="co-total">
                <span>{isDeposit ? (vm ? 'الدفعة الأولى اليوم' : 'عربون الحجز اليوم') : 'المستحق اليوم'}</span>
                <div>
                  <b>{dueTodayLabel}</b>
                  {!usd && <small>≈ {payAmount}</small>}
                  <small><LocalPrice jod={usd ? null : nowJOD} usd={usd ? nowUSD : null} hideFor={['USD']} style={{ opacity: 1, fontSize: 12 }} /></small>
                </div>
              </div>

              <ul className="co-perks">
                <li><CheckCircle2 size={15} /> مقعدك يُحجز فور إتمام الدفع</li>
                <li><CheckCircle2 size={15} /> إيصال الدفع يصلك على بريدك الإلكتروني</li>
                {isDeposit && <li><CheckCircle2 size={15} /> باقي المبلغ يُرتَّب مع مستشارتك أثناء الدورة، بلا فوائد</li>}
                <li><CheckCircle2 size={15} /> جرّب الجلسة الأولى: إن لم تناسبك، نعيد لك المبلغ كاملاً خلال 24 ساعة من انتهائها</li>
                <li><CheckCircle2 size={15} /> نرسل لك تأكيد الحجز وتفاصيل الدفعة على واتساب</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

// ── Sub-components ────────────────────────────────────────
function PlanChoice({ selected, onSelect, title, price, sub, badge }: {
  selected: boolean; onSelect: () => void; title: string; price: string; sub: string; badge?: string;
}) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="co-plan">
      {badge && <span className="co-plan-badge">{badge}</span>}
      <span className="co-plan-title">
        <span className="co-radio">{selected && <Check size={11} strokeWidth={4} color="#fff" />}</span>
        {title}
      </span>
      <span className="co-plan-price">{price}</span>
      <span className="co-plan-sub">{sub}</span>
    </button>
  );
}

// Country picker (flag + dial code) and the local number in one field.
// Drops the leading zero automatically; 16px+ font prevents iOS zoom.
function PhoneField({ dialCode, localPhone, invalid, onDialChange, onLocalChange }: {
  dialCode: string;
  localPhone: string;
  invalid?: boolean;
  onDialChange: (code: string) => void;
  onLocalChange: (local: string) => void;
}) {
  const selected = DIAL_COUNTRIES.find(c => c && c.code === dialCode) as DialCountry | undefined;
  const example = selected?.code === '962' ? '791234567' : selected?.min === 8 ? '50123456' : '501234567';
  return (
    <div className="co-field">
      <label className="co-label" htmlFor="co-phone">رقم واتساب</label>
      <div className="co-phone" data-invalid={invalid ? 'true' : undefined}>
        <div className="co-phone-dial">
          <select value={dialCode} onChange={e => onDialChange(e.target.value)} aria-label="رمز الدولة">
            {DIAL_COUNTRIES.map((c, i) =>
              c === null
                ? <option key={`sep-${i}`} disabled>──────────</option>
                : <option key={`${c.code}-${i}`} value={c.code}>{c.flag} +{c.code}</option>
            )}
          </select>
          <ChevronDown size={14} />
        </div>
        <input
          id="co-phone" type="tel" inputMode="numeric" autoComplete="tel-national" enterKeyHint="go"
          value={localPhone}
          onChange={e => onLocalChange(e.target.value.replace(/[^\d\s\-()]/g, ''))}
          placeholder={example}
        />
      </div>
      <p className="co-hint">بدون الصفر الأوّل. نتواصل معك على هذا الرقم بخصوص الدورة.</p>
    </div>
  );
}
