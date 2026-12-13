import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Info, ChevronRight, ChevronLeft, Lock, Check, ChevronDown, Tag, CheckCircle2, X, ShieldCheck, Loader2, Video, MapPin, CalendarDays, Clock, UserRound } from 'lucide-react';
import logo from '@assets/optimized/kaseet-logo-160.webp';
import LocalPrice from '@/components/LocalPrice';
import './CheckoutPage.css';
import { useCoursePricing } from '@/hooks/useCoursePricing';
import { MASTERCLASS_PAGES, voiceMasterclassAmounts } from '@/lib/masterclassCheckout';
import { useLang } from '@/i18n/LanguageContext';
import { STATS } from '@/data/stats';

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
  'arabic-language':   'إتقان اللغة العربية وفنون النطق والأداء الصوتي',
  'masar-soti':        'ماستركلاس التعليق والأداء الصوتي',
  'masar-elami':       'ماستركلاس الإعلام المتكامل',
  'masar-khataba':     'ماستركلاس الخطابة',
};

/** English course names, keyed by the same slugs (display only). */
const COURSE_NAMES_EN: Record<string, string> = {
  voiceover:           'Voice-over & Voice Performance Fundamentals',
  'voiceover-basics':  'Voice-over & Voice Performance Fundamentals',
  'voiceover-advanced': 'Voice-over · Advanced Track',
  presenter:           'Intensive Course: The Professional Presenter',
  'public-speaking':   'The Art of Impactful Public Speaking',
  'arabic-language':   'Arabic Mastery: Pronunciation & Voice Performance',
  'masar-soti':        'Voice-over & Voice Performance Masterclass',
  'masar-elami':       'Integrated Media Masterclass',
  'masar-khataba':     'Public Speaking Masterclass',
};

const DEPOSIT_JOD = 50;
const DEPOSIT_USD_LIVE = 250; // masterclass online deposit — must match checkout.ts DEPOSIT_USD_LIVE
const FX_USD = 1.41;

function jodToUSD(jod: number) { return Math.ceil(jod * FX_USD); }
function splitInstallments(total: number): [number, number, number] {
  const rest = total - DEPOSIT_JOD;
  const each = Math.round(rest / 2);
  return [DEPOSIT_JOD, each, rest - each];
}

// ─── Phone: country dial-code list ───────────────────────
// Arab countries first, then international.
// `label` is never shown (the picker shows flag + code); it is sent to the server as the customer's country, so it stays Arabic.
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

function validatePhone(dialCode: string, local: string, isEn = false): string | null {
  const digits = local.replace(/\D/g, '').replace(/^0+/, '');
  const entry = DIAL_COUNTRIES.find(c => c && c.code === dialCode) as DialCountry | undefined;
  if (!entry) return isEn ? 'Choose a country code' : 'اختر رمز الدولة';
  if (digits.length < entry.min) return isEn ? `Phone number is too short: at least ${entry.min} digits needed` : `رقم الهاتف قصير، المطلوب ${entry.min} أرقام على الأقل`;
  if (digits.length > entry.max) return isEn ? `Phone number is too long: ${entry.max} digits maximum` : `رقم الهاتف طويل، الحدّ الأقصى ${entry.max} أرقام`;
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
  const { tr, isEn } = useLang();
  const [plan, setPlan] = useState<Plan>(
    planParam === 'full' || planParam === 'deposit' ? planParam : 'deposit',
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
  const courseName = (isEn ? COURSE_NAMES_EN[courseSlug] : COURSE_NAMES[courseSlug]) ?? courseSlug;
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
    <main className="co" aria-busy="true">
      <div className="co-wrap" role="status" aria-label={tr('جارٍ تجهيز الحجز', 'Preparing your booking')}>
        <div className="co-top">
          <span className="co-sk" style={{ width: 120, height: 34 }} />
          <span className="co-secure"><ShieldCheck size={15} /> {tr('دفع آمن ومشفّر', 'Secure, encrypted payment')}</span>
        </div>
        <header className="co-head">
          <h1>{tr('إتمام الحجز', 'Complete your booking')}</h1>
          <p>{tr('لحظة… نجهّز مقعدك.', 'One moment… getting your seat ready.')}</p>
        </header>
        <div className="co-grid">
          <div className="co-card">
            <span className="co-sk" style={{ height: 96 }} />
            <span className="co-sk" style={{ height: 52, marginTop: 14 }} />
            <span className="co-sk" style={{ height: 52, marginTop: 14 }} />
            <span className="co-sk co-sk--gold" style={{ height: 56, marginTop: 22 }} />
          </div>
        </div>
      </div>
    </main>
  );

  if (cohortsError || !cohort || !cohortBookable || !apiPricing || !modeAvailable || (courseSlug === 'voiceover-advanced' && !trackParam)) return (
    <main className="co">
      <div className="co-state" role="alert">
        <div>
          <h1>{tr('تعذّر فتح الحجز', 'We couldn’t open the booking')}</h1>
          <p>
            {cohortsError || !apiPricing
              ? tr('تعذّر تحميل بيانات الحجز. يرجى إعادة المحاولة.', 'We couldn’t load the booking details. Please try again.')
              : tr('الشعبة المختارة غير متاحة للحجز حالياً. يرجى العودة إلى الدورة واختيار شعبة متاحة.', 'This cohort isn’t open for booking right now. Please go back to the course and pick an available cohort.')}
          </p>
          <div className="co-state-actions">
            <button type="button" className="co-pay" onClick={() => window.location.reload()}>{tr('إعادة المحاولة', 'Try again')}</button>
            <button type="button" className="co-btn-ghost" onClick={() => navigate(backHref)}>{tr('العودة إلى الدورة', 'Back to the course')}</button>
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
  // Other masterclasses online: $250 now + two instalments, like the API.
  const liveDeposit = isLive && isMasterclass && !vm;
  // Other online courses: half today, half later — must match checkout.ts liveFirstHalfUSD.
  const liveHalf = isLive && !isMasterclass && !vm;
  const halfUSD = Math.ceil(effectiveTotalUSD / 2);
  const usd = isLive || Boolean(vm);
  const showPlans = true;
  const nowJOD = usd ? 0 : plan === 'full' ? effectiveTotalJOD : dep;
  const nowUSD = vm
    ? (plan === 'full' ? vm.full : vm.deposit)
    : isLive
      ? (plan === 'deposit' ? (liveDeposit ? DEPOSIT_USD_LIVE : liveHalf ? halfUSD : effectiveTotalUSD) : effectiveTotalUSD)
      : jodToUSD(nowJOD);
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
        setDiscountErr(data.error ?? tr('الكود غير صالح', 'This code isn’t valid'));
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
      setDiscountErr(tr('تعذّر التحقق من الكود، حاول مجدداً', 'We couldn’t check this code. Please try again.'));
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
  const NAME_ERR = tr('اكتب اسمك', 'Please enter your name');

  async function handlePay() {
    // The cohort can disappear if the page state refreshes while the form is open.
    if (!cohort) {
      setError(tr('تعذر العثور على الشعبة المختارة. يرجى العودة واختيار شعبة أخرى.', 'We couldn’t find the selected cohort. Please go back and choose another one.'));
      return;
    }
    const selectedCohort = cohort;
    const name = fullName.trim().replace(/\s+/g, ' ');
    if (name.length < 2) { setError(NAME_ERR); nameRef.current?.focus(); return; }
    const phoneErr = validatePhone(dialCode, localPhone, isEn);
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
          setError(tr('للأسف نفدت مقاعد هذه الدفعة. جرّب دفعة أخرى.', 'Sorry, this cohort is now full. Please try another cohort.'));
        } else {
          setError(data.error ?? tr('حدث خطأ، حاول مجدداً', 'Something went wrong. Please try again.'));
        }
        setLoading(false);
        return;
      }
      // Redirect to Stripe
      window.location.href = data.url;
    } catch {
      setError(tr('تعذّر الاتصال بالخادم، تحقّق من الإنترنت وأعد المحاولة', 'We couldn’t reach the server. Check your internet connection and try again.'));
      setLoading(false);
    }
  }

  const isDeposit = showPlans && plan === 'deposit';
  const JD = tr('د.أ', 'JOD');
  const dueTodayLabel = usd ? `$${nowUSD}` : `${nowJOD} ${JD}`;
  const payAmount = <bdi dir="ltr">${nowUSD}</bdi>;
  // On the button: the price the student saw (JOD), with the dollar charge beside it.
  const btnAmount = showFxNotice
    ? <><bdi>{nowJOD} {JD}</bdi> <span className="co-pay-fx">(≈ <bdi dir="ltr">${nowUSD}</bdi>)</span></>
    : payAmount;
  const totalBefore = usd ? totalUSD : totalJOD;
  const totalAfter = vm ? (plan === 'full' ? vm.full : vmList) : usd ? effectiveTotalUSD : effectiveTotalJOD;
  const saved = (discountCode || vm) && totalBefore !== totalAfter ? totalBefore - totalAfter : 0;
  const fullPaySaved = vm && plan === 'full' ? vm.saving : 0;
  // Display-only date: English formats the ISO date; start_ar (Arabic) is still what's sent to the server.
  const startLabel = isEn && cohort.start
    ? new Date(`${cohort.start}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : cohort.start_ar;
  const money = (n: number) => (usd ? `$${n}` : `${n} ${JD}`);
  // What's left after today's payment, split in two instalments.
  const laterTotal = isDeposit ? (usd ? totalAfter - nowUSD : inst2 + inst3) : 0;
  const plans = vm
    ? { dep: { title: tr('قسّط على 3 دفعات', 'Split into 3 payments'), price: `$${vm.deposit}`, sub: tr(`اليوم، والباقي $${vm.remaining} على دفعتين`, `today, then $${vm.remaining} in two instalments`) },
        full: { title: tr('ادفع كاملاً', 'Pay in full'), price: `$${vm.full}`, sub: tr(`بدلاً من $${totalUSD}`, `instead of $${totalUSD}`) } }
    : liveDeposit
      ? { dep: { title: tr('احجز بعربون', 'Book with a deposit'), price: `$${DEPOSIT_USD_LIVE}`, sub: tr(`والباقي $${effectiveTotalUSD - DEPOSIT_USD_LIVE} على دفعتين`, `then $${effectiveTotalUSD - DEPOSIT_USD_LIVE} in two instalments`) },
          full: { title: tr('ادفع كاملاً', 'Pay in full'), price: `$${effectiveTotalUSD}`, sub: tr('دفعة واحدة', 'One payment') } }
      : liveHalf
      ? { dep: { title: tr('قسّط على دفعتين', 'Split into two payments'), price: `$${halfUSD}`, sub: tr(`اليوم، والباقي $${effectiveTotalUSD - halfUSD} لاحقاً`, `today, then $${effectiveTotalUSD - halfUSD} later`) },
          full: { title: tr('ادفع كاملاً', 'Pay in full'), price: `$${effectiveTotalUSD}`, sub: saved ? tr(`بدلاً من $${totalUSD}`, `instead of $${totalUSD}`) : tr('دفعة واحدة', 'One payment') } }
      : { dep: { title: tr('احجز بعربون', 'Book with a deposit'), price: `${dep} ${JD}`, sub: tr(`والباقي ${effectiveTotalJOD - dep} د.أ لاحقاً`, `then ${effectiveTotalJOD - dep} JOD later`) },
          full: { title: tr('ادفع كاملاً', 'Pay in full'), price: `${effectiveTotalJOD} ${JD}`, sub: saved ? tr(`بدلاً من ${totalJOD} د.أ`, `instead of ${totalJOD} JOD`) : tr('دفعة واحدة', 'One payment') } };
  // Highlight the phone field for phone/country-code errors (Arabic or English wording).
  const phoneInvalid = Boolean(error) && /رقم|الهاتف|رمز|phone number|country code/i.test(error);
  const nameInvalid = error === NAME_ERR;

  return (
    <main className="co">
      <div className="co-wrap">
        <div className="co-top">
          <a href="/" className="co-logo" aria-label={tr('كاسيت أكاديمي — الرئيسية', 'Kaseet Academy home')}><img src={logo} alt="" width={64} height={34} /></a>
          <button type="button" className="co-back" onClick={() => navigate(backHref)}>
            {isEn ? <ChevronLeft size={18} /> : <ChevronRight size={18} />} {tr('العودة للدورة', 'Back to course')}
          </button>
          <span className="co-secure"><ShieldCheck size={15} /> {tr('دفع آمن ومشفّر', 'Secure, encrypted payment')}</span>
        </div>

        <ol className="co-steps" aria-label={tr('خطوات الحجز', 'Booking steps')}>
          <li data-state="done"><span><Check size={12} strokeWidth={3.5} /></span> {tr('اخترت الدفعة', 'Cohort chosen')}</li>
          <li data-state="current"><span>2</span> {tr('بياناتك', 'Your details')}</li>
          <li><span>3</span> {tr('الدفع الآمن', 'Secure payment')}</li>
        </ol>
        <header className="co-head">
          <h1>{tr('إتمام الحجز', 'Complete your booking')}</h1>
          <p>{tr('دقيقة واحدة: اسمك ورقم واتساب، ثم تدفع بالبطاقة أو Apple Pay أو Google Pay.', 'One minute: your name and WhatsApp number, then pay by card, Apple Pay or Google Pay.')}</p>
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
                <h2 id="co-plan-h"><span className="co-num">1</span> {tr('طريقة الدفع', 'How you’ll pay')}</h2>
                <div className="co-plans" role="radiogroup" aria-labelledby="co-plan-h">
                  <PlanChoice
                    selected={plan === 'deposit'} onSelect={() => setPlan('deposit')}
                    title={plans.dep.title} price={plans.dep.price} sub={plans.dep.sub} badge={liveHalf ? undefined : tr('الأكثر اختياراً', 'Most popular')}
                  />
                  <PlanChoice
                    selected={plan === 'full'} onSelect={() => setPlan('full')}
                    title={plans.full.title} price={plans.full.price} sub={plans.full.sub} badge={vm ? tr(`وفّر $${vm.saving}`, `Save $${vm.saving}`) : undefined}
                  />
                </div>
              </section>
            )}

            <section className="co-section" aria-labelledby="co-you-h">
              <h2 id="co-you-h">{showPlans && <span className="co-num">2</span>} {tr('بياناتك', 'Your details')}</h2>
              <div className="co-field">
                <label className="co-label" htmlFor="co-name">{tr('الاسم الكامل', 'Full name')}</label>
                <input
                  id="co-name" ref={nameRef} className="co-input" value={fullName}
                  autoComplete="name" enterKeyHint="next" aria-invalid={nameInvalid}
                  onChange={e => { setFullName(e.target.value); setError(''); }}
                  placeholder={tr('مثال: محمد الأحمد', 'e.g. Sara Ahmad')}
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
                      <b>{tr('تم تطبيق الكود', 'Code applied:')} {discountCode}</b>
                      {discountLabel && <small>{discountLabel}</small>}
                    </div>
                  </div>
                  <button type="button" className="co-icon-btn" onClick={removeDiscount} aria-label={tr('إزالة كود الخصم', 'Remove discount code')}><X size={16} /></button>
                </div>
              ) : showDiscount ? (
                <div>
                  <div className="co-discount">
                    <input
                      ref={discountInputRef} className="co-input" value={discountInput} autoFocus
                      aria-label={tr('كود الخصم', 'Discount code')} placeholder={tr('كود الخصم', 'Discount code')} aria-invalid={Boolean(discountErr)}
                      onChange={e => { setDiscountInput(e.target.value.toUpperCase()); setDiscountErr(''); }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyDiscount(); } }}
                    />
                    <button type="button" className="co-btn-sec" onClick={applyDiscount} disabled={discountChecking || !discountInput.trim()}>
                      {discountChecking ? <Loader2 size={16} className="co-spin" /> : tr('تطبيق', 'Apply')}
                    </button>
                  </div>
                  {discountErr && <p className="co-err">{discountErr}</p>}
                </div>
              ) : (
                <button type="button" className="co-link" onClick={() => setShowDiscount(true)}>
                  <Tag size={14} /> {tr('عندك كود خصم؟', 'Have a discount code?')}
                </button>
              )}
            </div>

            {error && (
              <div className="co-alert" role="alert"><Info size={18} style={{ flexShrink: 0, marginTop: 1 }} /> {error}</div>
            )}

            <div className="co-pay-area">
              <button type="submit" className="co-pay" disabled={loading}>
                {loading
                  ? <><Loader2 size={20} className="co-spin" /> {tr('جارٍ فتح صفحة الدفع…', 'Opening the payment page…')}</>
                  : <><Lock size={18} strokeWidth={2.6} /> {isDeposit
                      ? tr(<>احجز مقعدك وادفع {btnAmount}</>, <>Book your seat and pay {btnAmount}</>)
                      : tr(<>ادفع {btnAmount} بأمان</>, <>Pay {btnAmount} securely</>)}</>}
              </button>
              <div className="co-methods" aria-label={tr('طرق الدفع المتاحة', 'Accepted payment methods')}>
                <span className="co-method">Apple Pay</span>
                <span className="co-method">Google Pay</span>
                <span className="co-method">Visa · Mastercard</span>
              </div>
              <p className="co-fine">
                {tr(<>تنتقل لصفحة الدفع الآمنة من <strong>Stripe</strong>، وفيها تكتب بريدك لاستلام الإيصال.</>,
                    <>You’ll move to <strong>Stripe</strong>’s secure payment page, where you enter your email for the receipt.</>)}
                {showFxNotice && <><br />{tr(<>يُحصَّل المبلغ بالدولار ({payAmount}) وقد يضيف بنكك 2–3% عمولة تحويل.</>, <>You’re charged in US dollars ({payAmount}); your bank may add a 2–3% conversion fee.</>)}</>}
              </p>
            </div>
            <StudentProof live={isLive} />
          </form>

          {/* ── Order summary ───────────────────────────── */}
          <aside className="co-summary" aria-label={tr('ملخّص الطلب', 'Order summary')}>
            <div className="co-sum">
              <span className="co-chip">{isLive ? <Video size={13} /> : <MapPin size={13} />} {isLive ? tr('مباشر عن بُعد', 'Live remote') : tr('حضوري في استوديو كاسيت', 'In-person at Kaseet Studio')}</span>
              <h2>{courseName}</h2>
              <ul className="co-meta">
                <li><CalendarDays size={16} /> {tr('تبدأ', 'Starts')} {startLabel} · {cohort.days}</li>
                {cohort.time_ar && <li><Clock size={16} /> {cohort.time_ar}</li>}
                <li><UserRound size={16} /> {cohort.trainer}</li>
                {cohort.platform && <li>{isLive ? <Video size={16} /> : <MapPin size={16} />} {cohort.platform}</li>}
              </ul>
              {cohort.remaining <= 5 && (
                <span className="co-seats">{cohort.remaining === 1 ? tr('بقي مقعد واحد', 'Only 1 seat left') : tr(`بقي ${cohort.remaining} مقاعد`, `Only ${cohort.remaining} seats left`)}</span>
              )}

              <div className="co-lines" data-plain={!saved && !isDeposit ? "" : undefined}>
                <div className="co-line"><span>{isMasterclass ? tr('سعر الماستركلاس', 'Masterclass price') : tr('سعر الدورة', 'Course price')}</span>{saved ? <s>{money(totalBefore)}</s> : <span>{money(totalBefore)}</span>}</div>
                {vm ? (
                  <>
                    {codeSavedUSD > 0 && <div className="co-line co-line--save"><span>{tr('خصم', 'Discount')} {discountCode}</span><span>−{money(codeSavedUSD)}</span></div>}
                    {fullPaySaved > 0 && <div className="co-line co-line--save"><span>{tr('خصم الدفع الكامل', 'Pay-in-full discount')}</span><span>−{money(fullPaySaved)}</span></div>}
                  </>
                ) : saved > 0 && <div className="co-line co-line--save"><span>{discountCode ? `${tr('خصم', 'Discount')} ${discountCode}` : tr('خصم الدفع الكامل', 'Pay-in-full discount')}</span><span>−{money(saved)}</span></div>}
                {isDeposit && <div className="co-line"><span>{liveHalf ? tr('يُدفع لاحقاً', 'Paid later') : tr('يُدفع لاحقاً على دفعتين', 'Paid later in two instalments')}</span><span>{money(laterTotal)}</span></div>}
              </div>
              <div className="co-total">
                <span>{isDeposit ? (vm || liveHalf ? tr('الدفعة الأولى اليوم', 'First payment today') : tr('عربون الحجز اليوم', 'Deposit due today')) : tr('المستحق اليوم', 'Due today')}</span>
                <div>
                  <b>{dueTodayLabel}</b>
                  {!usd && <small>≈ {payAmount}</small>}
                  <small><LocalPrice jod={usd ? null : nowJOD} usd={usd ? nowUSD : null} hideFor={['USD']} style={{ opacity: 1, fontSize: 12 }} /></small>
                </div>
              </div>

              <ul className="co-perks">
                <li><CheckCircle2 size={15} /> {tr('مقعدك يُحجز فور إتمام الدفع', 'Your seat is reserved as soon as you pay')}</li>
                <li><CheckCircle2 size={15} /> {tr('إيصال الدفع يصلك على بريدك الإلكتروني', 'Your payment receipt arrives by email')}</li>
                {isDeposit && <li><CheckCircle2 size={15} /> {tr('باقي المبلغ يُرتَّب مع مستشارتك أثناء الدورة، بلا فوائد', 'The balance is arranged with your advisor during the course, interest-free')}</li>}
                <li><CheckCircle2 size={15} /> {tr('نرسل لك تأكيد الحجز وتفاصيل الدفعة على واتساب', 'We send your booking confirmation and cohort details on WhatsApp')}</li>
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
  const { tr } = useLang();
  const selected = DIAL_COUNTRIES.find(c => c && c.code === dialCode) as DialCountry | undefined;
  const example = selected?.code === '962' ? '791234567' : selected?.min === 8 ? '50123456' : '501234567';
  return (
    <div className="co-field">
      <label className="co-label" htmlFor="co-phone">{tr('رقم واتساب', 'WhatsApp number')}</label>
      <div className="co-phone" data-invalid={invalid ? 'true' : undefined}>
        <div className="co-phone-dial">
          <select value={dialCode} onChange={e => onDialChange(e.target.value)} aria-label={tr('رمز الدولة', 'Country code')}>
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
      <p className="co-hint">{tr('بدون الصفر الأوّل. نتواصل معك على هذا الرقم بخصوص الدورة.', 'Without the leading zero. We’ll contact you on this number about the course.')}</p>
    </div>
  );
}


/* What students wrote on Google Maps (Kaseet Studio listing), with the profile photo from their own review
   (saved in /img/testimonials/checkout; different people from the home-page reviews). Shortened with an ellipsis, never reworded. */
const PROOF = [
  { name: 'غفران حاتم', img: '/img/testimonials/checkout/ghufran.webp', online: true, ar: 'من أجمل المشاركات الاونلاين الي عملتها الصراحة… وأكيد ماراح تكون المشاركة الأخيرة.' },
  { name: 'طلال أبو جيب', img: '/img/testimonials/checkout/talal.webp', ar: 'افضل كورس عملته للأمانة وبكل صراحة وشفافية.' },
  { name: 'أمين نوفل', img: '/img/testimonials/checkout/ameen.webp', ar: 'تجربة ممتازة اكتشفت معهم مهارة مميزة بالتعليق الصوتي.' },
  { name: 'زهراء تحسين', img: '/img/testimonials/checkout/zahraa.webp', ar: 'كانت تجربة رائعة و غنية… تجمع بين الخبرة العملية و المعلومات المهمة.' },
  { name: 'ولاء ناصر', img: '/img/testimonials/checkout/walaa.webp', ar: 'دورة التعليق الصوتي، كانت مميزة جداً ومفيدة جداً.. استفدت كتير.' },
  { name: 'محمد سحويل', img: '/img/testimonials/checkout/mohammad.webp', ar: 'تجربة رائعة و ثرية و تضيفلك جديد في كل محاضرة.' },
];

function StudentProof({ live }: { live: boolean }) {
  const { tr, isEn } = useLang();
  const list = live ? PROOF : [...PROOF.filter(p => !p.online), ...PROOF.filter(p => p.online)];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI(k => (k + 1) % list.length), 5000);
    return () => window.clearInterval(id);
  }, [list.length]);
  const p = list[i];
  return (
    <a className="co-proof" href={STATS.googleMapsUrl} target="_blank" rel="noopener noreferrer"
      aria-label={tr('اقرأ تقييمات كاسيت على خرائط جوجل', 'Read Kaseet reviews on Google Maps')}>
      <div className="co-proof-top">
        <span className="co-proof-faces" aria-hidden="true">
          {list.slice(0, 3).map(f => <img key={f.img} src={f.img} alt="" loading="lazy" decoding="async" />)}
        </span>
        <span className="co-proof-stars" aria-hidden="true">★★★★★</span>
        <b>{STATS.googleRating.toFixed(1)}</b>
        <span>{tr(`· ${STATS.googleReviews} تقييم على Google`, `· ${STATS.googleReviews} Google reviews`)}</span>
      </div>
      {!isEn && (
        <figure key={p.name} className="co-proof-q">
          <img src={p.img} alt="" loading="lazy" decoding="async" />
          <div>
            <blockquote>«{p.ar}»</blockquote>
            <figcaption>{p.name}{p.online ? ' · تدرّبت أونلاين' : ''} · تقييم على Google</figcaption>
          </div>
        </figure>
      )}
    </a>
  );
}
