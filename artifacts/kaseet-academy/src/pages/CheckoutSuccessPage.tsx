import { useEffect, useRef, useState } from 'react';
import { CheckCircle, Clock, MessageCircle, CalendarPlus, Home } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';

interface Order {
  id: string;
  courseSlug: string;
  cohortId: number;
  mode: string;
  plan: string;
  customer: { firstName: string; lastName: string; email?: string; phone: string };
  totalJOD: number;
  totalUSD: number;
  paidJOD: number;
  remainingJOD: number;
  chargedUsd?: string | number | null;
  status: string;
}

const DARK      = '#0D0B14';
const CREAM     = '#F5F4F0';
const CREAM_CARD= '#FDFCF8';
const INK       = '#18202F';
const INK2      = '#4B5563';
const GREEN     = '#16a34a';
const TEAL      = '#17796B'; // --k-teal-t (this page is always on cream)
const CREAM_LINE= 'rgba(24,32,47,.1)';
const F         = 'var(--font-ar)';

const API = '/api';

// ─── Advisor config ───────────────────────────────────────
const ADVISORS: Record<string, { name: string; nameEn: string; phone: string }> = {
  onsite: { name: 'آية',   nameEn: 'Aya',    phone: '962790234483' },
  live:   { name: 'ياقوت', nameEn: 'Yaqout', phone: '962771052222' },
};
const DEFAULT_ADVISOR = ADVISORS.live;

const COURSE_NAMES: Record<string, string> = {
  voiceover:          'أساسيات التعليق والأداء الصوتي',
  'voiceover-basics': 'أساسيات التعليق والأداء الصوتي',
  'voiceover-advanced': 'التعليق الصوتي · المسار المتقدّم',
  presenter:          'الدورة المكثّفة: المذيع المحترف',
  'public-speaking':  'فن الخطابة والإلقاء الجماهيري المؤثّر',
  'arabic-language':  'إتقان اللغة العربية وفنون النطق والأداء الصوتي',
};

/** English course names, keyed by the same slugs (display only). */
const COURSE_NAMES_EN: Record<string, string> = {
  voiceover:          'Voice-over & Voice Performance Fundamentals',
  'voiceover-basics': 'Voice-over & Voice Performance Fundamentals',
  'voiceover-advanced': 'Voice-over · Advanced Track',
  presenter:          'Intensive Course: The Professional Presenter',
  'public-speaking':  'The Art of Impactful Public Speaking',
  'arabic-language':  'Arabic Mastery: Pronunciation & Voice Performance',
};

// ─── Stages ───────────────────────────────────────────────
// 'loading'  — polling, up to 20 s
// 'confirmed' — order found
// 'pending'  — 20 s passed, no order yet (payment DID go through)
type Stage = 'loading' | 'confirmed' | 'pending';

export default function CheckoutSuccessPage() {
  // ⚠️ IMPORTANT: Wouter's useLocation()[0] returns pathname only — no query string.
  // Always read session_id from the real window.location.search.
  const params    = new URLSearchParams(window.location.search);
  const sessionId = params.get('session_id') ?? '';
  const { tr, isEn } = useLang();

  const [stage, setStage] = useState<Stage>('loading');
  const [order, setOrder]  = useState<Order | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    // If Stripe somehow didn't send session_id, go straight to pending reassurance
    if (!sessionId) {
      setStage('pending');
      return;
    }

    // ── Poll every 2 s for up to 20 s ──────────────────────
    async function checkStatus() {
      if (!mountedRef.current) return;
      try {
        const resp = await fetch(
          `${API}/checkout/status?session_id=${encodeURIComponent(sessionId)}`,
          { credentials: 'include' },
        );
        if (!resp.ok) return; // non-2xx → keep retrying (don't crash)

        const data = await resp.json();
        if (!mountedRef.current) return;

        if (data.status && data.status !== 'pending') {
          // Order confirmed — stop everything, show success
          clearInterval(timerRef.current!);
          clearTimeout(timeoutRef.current!);
          setOrder(data.order);
          setStage('confirmed');
        }
        // else: still pending → do nothing, interval fires again in 2 s
      } catch {
        // Network hiccup — silently retry; never show an error to a paying customer
      }
    }

    // First check immediately, then every 2 s
    checkStatus();
    timerRef.current = setInterval(checkStatus, 2000);

    // After 20 s without confirmation → show reassurance (NOT an error)
    timeoutRef.current = setTimeout(async () => {
      if (!mountedRef.current) return;
      clearInterval(timerRef.current!);

      // Still no order after 20 s — show pending reassurance
      setStage('pending');

      // Alert the team so someone can verify manually
      try {
        await fetch(`${API}/checkout/alert-team`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        });
      } catch {
        // Non-fatal: even if this fails, the user still sees the reassurance screen
      }
    }, 20_000);

    return () => {
      mountedRef.current = false;
      clearInterval(timerRef.current!);
      clearTimeout(timeoutRef.current!);
    };
  }, [sessionId]);

  const courseName = order ? ((isEn ? COURSE_NAMES_EN[order.courseSlug] : COURSE_NAMES[order.courseSlug]) ?? order.courseSlug) : '';
  const modeLabel  = order?.mode === 'onsite' ? tr('حضوري', 'In-person') : tr('مباشر عن بُعد', 'Live remote');
  // Online orders and the voice masterclass are priced in dollars.
  const isLive     = order?.mode === 'live' || (order != null && order.totalJOD === 0 && order.totalUSD > 0);
  const paidUSD    = order ? Number(order.chargedUsd ?? 0) : 0;
  // Paying in full may carry a discount (voice masterclass), so nothing is left then.
  const remainingUSD = order && order.plan !== 'full' ? Math.max(0, Math.round(order.totalUSD - paidUSD)) : 0;
  // Paid, but the seat still needs the team (cohort filled up meanwhile, or refunded).
  const needsReview = order != null && ['overbooked', 'refunded', 'cancelled'].includes(order.status);
  const advisor    = order ? (ADVISORS[order.mode] ?? DEFAULT_ADVISOR) : DEFAULT_ADVISOR;

  const advisorName = isEn ? advisor.nameEn : advisor.name;

  const waMsg = order
    ? encodeURIComponent(tr(
        `مرحباً 👋 تمّ تسجيلي في ${courseName} — ${modeLabel} (الدفعة #${order.cohortId}، الطلب ${order.id})`,
        `Hi 👋 I've just enrolled in ${courseName} — ${modeLabel} (cohort #${order.cohortId}, order ${order.id})`,
      ))
    : encodeURIComponent(tr('مرحباً، أتحقّق من حالة تسجيلي في كاسيت أكاديمي.', "Hi, I'm checking on my enrolment status at Kaseet Academy."));

  // ── Reference number: last 8 chars of session_id ──────────
  const refNum = sessionId.slice(-8).toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: CREAM, fontFamily: F, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 100 }}>
      <div style={{ maxWidth: 560, width: '100%', padding: '0 20px 60px' }}>

        {/* ① LOADING — polling in progress */}
        {stage === 'loading' && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div
              className="ka-spin"
              style={{
                width: 52, height: 52,
                border: `4px solid ${CREAM_LINE}`,
                borderTopColor: DARK,
                borderRadius: '50%',
                margin: '0 auto 24px',
              }}
            />
            <h2 style={{ fontWeight: 800, fontSize: 22, color: INK, margin: '0 0 10px' }}>
              {tr('جارٍ تأكيد دفعك…', 'Confirming your payment…')}
            </h2>
            <p style={{ color: INK2, fontSize: 14, margin: 0 }}>
              {tr('لحظات ونؤكّد تسجيلك. لا تُغلق الصفحة.', 'Just a moment while we confirm your enrolment. Please don’t close this page.')}
            </p>
          </div>
        )}

        {/* ② PENDING — 20 s passed, reassurance (NEVER say "error") */}
        {stage === 'pending' && (
          <div style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 24, padding: '36px 28px', textAlign: 'center' }}>
            <Clock size={52} style={{ color: TEAL, marginBottom: 18 }} />
            <h2 style={{ fontWeight: 800, fontSize: 22, color: INK, margin: '0 0 14px' }}>
              {tr('تمّ استلام دفعك ✅', 'Payment received ✅')}
            </h2>
            <p style={{ color: INK2, fontSize: 14, margin: '0 0 8px', lineHeight: 1.7 }}>
              {tr('عمليّة الدفع اكتملت بنجاح. تأكيد التسجيل يستغرق دقيقة أحياناً وستصلك رسالة واتساب فور اكتماله.',
                  'Your payment went through. Confirming your enrolment can take a minute; you’ll get a WhatsApp message as soon as it’s done.')}
            </p>
            {refNum && (
              <p style={{ color: INK2, fontSize: 13, margin: '0 0 24px' }}>
                {tr('رقم المرجع:', 'Reference:')} <strong style={{ fontFamily: 'monospace', letterSpacing: 1 }}>{refNum}</strong>
              </p>
            )}
            <a
              href={`https://wa.me/${DEFAULT_ADVISOR.phone}?text=${waMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: DARK, borderRadius: 12, padding: '12px 24px',
                color: '#fff', fontWeight: 700, textDecoration: 'none', fontSize: 14,
              }}
            >
              <MessageCircle size={17} /> {tr('تحدّث مع مستشارتك', 'Chat with your advisor')}
            </a>
            <a
              href="/"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 12,
                border: `1.5px solid ${CREAM_LINE}`, borderRadius: 12, padding: '11px 22px',
                color: INK, fontWeight: 700, textDecoration: 'none', fontSize: 14,
              }}
            >
              <Home size={17} /> {tr('العودة للرئيسية', 'Back to home')}
            </a>
          </div>
        )}

        {/* ③ CONFIRMED — full order details */}
        {stage === 'confirmed' && order && (
          <div>
            {/* Success header card */}
            <div style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 24, padding: '32px 28px', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                {needsReview
                  ? <Clock size={44} style={{ color: TEAL, flexShrink: 0 }} />
                  : <CheckCircle size={44} style={{ color: GREEN, flexShrink: 0 }} />}
                <div>
                  <h2 style={{ margin: 0, fontWeight: 900, fontSize: 22, color: INK }}>
                    {needsReview ? tr('وصلتنا دفعتك — سيتواصل معك فريقنا', 'We’ve received your payment — our team will be in touch') : tr('تمّ تثبيت مقعدك ✅', 'Your seat is confirmed ✅')}
                  </h2>
                  {needsReview && (
                    <div style={{ fontSize: 13.5, color: INK2, marginTop: 6, lineHeight: 1.7 }}>
                      {order.status === 'overbooked'
                        ? tr('امتلأت الدفعة في اللحظة نفسها التي أتممت فيها الدفع. سيتواصل معك فريقنا خلال يوم عمل لنقلك إلى أقرب دفعة أو إعادة المبلغ كاملاً.', 'The cohort filled up at the very moment you paid. Our team will contact you within one working day to move you to the next cohort or refund the full amount.')
                        : tr('هذا الطلب قيد المراجعة لدى فريقنا. راسلنا على واتساب إن كان لديك أي سؤال.', 'Our team is reviewing this order. Message us on WhatsApp if you have any questions.')}
                    </div>
                  )}
                  <div style={{ fontSize: 13, color: INK2, marginTop: 4 }}>
                    {tr('رقم الطلب:', 'Order no.:')} <b>{order.id}</b>
                  </div>
                </div>
              </div>

              <InfoRow label={tr('البرنامج', 'Programme')} value={`${courseName} — ${modeLabel}`} />
              <InfoRow label={tr('الدفعة', 'Cohort')}    value={`#${order.cohortId}`} />
              <InfoRow label={tr('الاسم', 'Name')}     value={`${order.customer.firstName} ${order.customer.lastName}`} />

              {isLive ? (
                <>
                  <InfoRow label={tr('الإجمالي', 'Total')} value={`$${order.totalUSD}`} />
                  {paidUSD > 0 && <InfoRow label={tr('المدفوع', 'Paid')} value={`$${paidUSD}`} />}
                  {paidUSD > 0 && remainingUSD > 0 && (
                    <InfoRow label={tr('المتبقّي', 'Remaining')} value={`$${remainingUSD}`} highlight />
                  )}
                </>
              ) : (
                <>
                  <InfoRow label={tr('الإجمالي', 'Total')}   value={tr(`${order.totalJOD} ديناراً`, `${order.totalJOD} JOD`)} />
                  <InfoRow label={tr('المدفوع', 'Paid')}    value={tr(`${order.paidJOD} ديناراً`, `${order.paidJOD} JOD`)} />
                  {order.remainingJOD > 0 && (
                    <InfoRow label={tr('المتبقّي', 'Remaining')} value={tr(`${order.remainingJOD} ديناراً`, `${order.remainingJOD} JOD`)} highlight />
                  )}
                </>
              )}
            </div>

            {/* Installment note */}
            {((!isLive && order.remainingJOD > 0) || (isLive && paidUSD > 0 && remainingUSD > 0)) && (
              <div style={{
                background: 'rgba(77,191,174,.10)',
                border: '1px solid rgba(77,191,174,.38)',
                borderRadius: 14, padding: '14px 18px', marginBottom: 16,
                fontSize: 13.5, color: INK2,
              }}>
                {tr('سيتواصل معك فريقنا قبل بدء الدورة لترتيب الأقساط الباقية.', 'Our team will contact you before the course starts to arrange the remaining instalments.')}
              </div>
            )}

            {/* CTAs */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/${advisor.phone}?text=${waMsg}`}
                target="_blank" rel="noopener noreferrer"
                style={{
                  flex: 1, minWidth: 160,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  background: DARK, borderRadius: 12, padding: '12px 0',
                  color: '#fff', fontWeight: 700, textDecoration: 'none', fontSize: 14,
                }}
              >
                <MessageCircle size={17} /> {tr('تحدّث مع', 'Chat with')} {advisorName}
              </a>
              <a
                href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(courseName)}&details=${encodeURIComponent(tr(`كاسيت أكاديمي — الطلب ${order.id}`, `Kaseet Academy — order ${order.id}`))}`}
                target="_blank" rel="noopener noreferrer"
                style={{
                  flex: 1, minWidth: 160,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  background: 'transparent', border: `1.5px solid ${CREAM_LINE}`,
                  borderRadius: 12, padding: '12px 0',
                  color: INK, fontWeight: 700, textDecoration: 'none', fontSize: 14,
                }}
              >
                <CalendarPlus size={17} /> {tr('أضِف للتقويم', 'Add to calendar')}
              </a>
              <a
                href="/"
                style={{
                  flex: 1, minWidth: 160,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  background: 'transparent', border: `1.5px solid ${CREAM_LINE}`,
                  borderRadius: 12, padding: '12px 0',
                  color: INK, fontWeight: 700, textDecoration: 'none', fontSize: 14,
                }}
              >
                <Home size={17} /> {tr('العودة للرئيسية', 'Back to home')}
              </a>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .ka-spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between',
      marginBottom: 10,
      fontSize: highlight ? 15 : 14,
      fontWeight: highlight ? 800 : 500,
      color: highlight ? '#dc2626' : '#4B5563',
    }}>
      <span style={{ color: '#18202F' }}>{label}</span>
      <span>{value}</span>
    </div>
  );
}
