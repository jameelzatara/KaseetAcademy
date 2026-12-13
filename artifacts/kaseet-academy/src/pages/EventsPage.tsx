/**
 * ⑪ EventsPage — صفحة الفعاليات
 * حالة فارغة افتراضية — تُملأ تلقائيًا عند إضافة أحداث
 */
import { Link } from 'wouter';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import SiteFooter from '../components/SiteFooter';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

const GOLD   = '#FFC107';      // call-to-action buttons only
const HONEY_INK = 'var(--ev-honey-ink)'; // honey accent as text, set per theme on the page wrapper
const honeyMix  = (p: number) => `color-mix(in srgb, var(--k-honey) ${p}%, transparent)`;
// Theme tokens, so the page matches the rest of the (dark-first) site.
const CREAM  = 'var(--k-bg)';
const INK    = 'var(--k-strong)';
const INK2   = 'rgb(var(--k-fg) / 0.72)';
const F      = 'var(--font-ar)';
const FP     = "'Poppins', sans-serif";

// ── بيانات الفعاليات — تُضاف هنا يدوياً ─────────────────
export interface KaseetEvent {
  slug:        string;
  title:       string;
  date:        string;      // YYYY-MM-DD
  date_ar:     string;
  time_ar:     string;
  location:    string;
  description: string;
  registerUrl?: string;
  isFree:      boolean;
  // English copy (optional — falls back to the Arabic fields)
  title_en?:       string;
  description_en?: string;
  date_en?:        string;   // e.g. '10 September 2026'
  time_en?:        string;   // e.g. '8:00 PM (Amman time)'
}

export const EVENTS: KaseetEvent[] = [
  // أضف الفعاليات هنا:
  // {
  //   slug: 'webinar-voice-aug-2026',
  //   title: 'ويبنار: أسرار الصوت الاحترافي',
  //   date: '2026-09-10',
  //   date_ar: '10 سبتمبر 2026',
  //   time_ar: '8:00 مساءً (توقيت عمّان)',
  //   location: 'Google Meet',
  //   description: 'جلسة مباشرة مع المدرّبة يسار عبده …',
  //   registerUrl: 'https://kaseet.com/checkout',
  //   isFree: false,
  // },
];

export default function EventsPage() {
  const { tr } = useLang();
  const { isLight } = useTheme();
  const upcoming = EVENTS.filter((e) => new Date(e.date) >= new Date());
  usePageMeta({
    title:       tr('الفعاليات | كاسيت أكاديمي', 'Events | Kaseet Academy'),
    description: tr('فعاليات وندوات مباشرة من أكاديمية كاسيت في مجال الصوت والإعلام.', 'Live events and seminars on voice and media from Kaseet Academy.'),
    // An empty events page shouldn't show up in search results.
    noIndex: upcoming.length === 0,
  });

  const past     = EVENTS.filter((e) => new Date(e.date) <  new Date());

  return (
    <>
      <div style={{ background: CREAM, minHeight: '100vh', paddingTop: 80, ['--ev-honey-ink' as string]: isLight ? '#9A6410' : 'var(--k-honey)' }}>

        {/* ── Hero ── */}
        <section style={{
          background: 'var(--k-deep)',
          padding: 'clamp(48px,8vw,96px) clamp(16px,4vw,48px)',
          textAlign: 'center',
        }}>
          <div style={{ maxWidth: 860, margin: '0 auto 20px' }}>
            <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('الفعاليات', 'Events') }]} theme="dark" />
          </div>
          <p className="k-eyebrow" style={{ marginBottom: 12 }}>{tr('فعاليات كاسيت', 'Kaseet events')}</p>
          <h1 style={{
            fontFamily: F, fontSize: 'clamp(28px,5vw,48px)', fontWeight: 900,
            color: 'var(--k-strong)', margin: 0,
          }}>{tr('الفعاليات والندوات', 'Events & seminars')}</h1>
          <p style={{
            fontFamily: F, fontSize: 'clamp(15px,1.8vw,18px)', color: 'rgb(var(--k-w) / 0.65)',
            marginTop: 12, maxWidth: 600, marginInline: 'auto',
          }}>
            {tr('ندوات مباشرة، ورش عمل، وأحداث استثنائية من كاسيت أكاديمي', 'Live seminars, workshops and special events from Kaseet Academy')}
          </p>
        </section>

        <div style={{ maxWidth: 860, margin: '0 auto', padding: 'clamp(32px,6vw,64px) clamp(16px,4vw,48px)' }}>

          {upcoming.length === 0 && past.length === 0 ? (
            /* ── الحالة الفارغة ── */
            <div style={{ textAlign: 'center', padding: '64px 24px' }}>
              <div style={{
                width: 88, height: 88, borderRadius: '50%',
                background: honeyMix(12), border: `2px solid ${honeyMix(38)}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 38, margin: '0 auto 24px',
              }}><CalendarDays size={36} strokeWidth={1.8} color="var(--ev-honey-ink)" aria-hidden="true" /></div>
              <h2 style={{
                fontFamily: F, fontSize: 'clamp(20px,3vw,26px)', fontWeight: 800,
                color: INK, margin: '0 0 12px',
              }}>
                {tr('لا توجد أحداث قادمة', 'No upcoming events')}
              </h2>
              <p style={{
                fontFamily: F, fontSize: 16, color: INK2, maxWidth: 460,
                marginInline: 'auto', lineHeight: 1.8,
              }}>
                {tr('نعمل على تجهيز فعاليات مميّزة — تابعنا على إنستغرام أو واتساب لتكون أوّل من يعلم.', 'We’re preparing something special. Follow us on Instagram or WhatsApp to be the first to know.')}
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 28, flexWrap: 'wrap' }}>
                <a
                  href="https://www.instagram.com/kaseetmedia/"
                  target="_blank" rel="noopener noreferrer"
                  style={{
                    background: GOLD, color: '#121927',
                    fontFamily: F, fontWeight: 700, fontSize: 15,
                    padding: '12px 28px', borderRadius: 999,
                    textDecoration: 'none', display: 'inline-block',
                  }}
                >
                  {tr('تابعنا على إنستغرام', 'Follow us on Instagram')}
                </a>
                <Link
                  href="/courses/voiceover"
                  style={{
                    background: 'transparent', border: `2px solid ${INK}`,
                    color: INK, fontFamily: F, fontWeight: 700, fontSize: 15,
                    padding: '12px 28px', borderRadius: 999,
                    textDecoration: 'none', display: 'inline-block',
                  }}
                >
                  {tr('استكشف الدورات', 'Explore courses')}
                </Link>
              </div>
            </div>
          ) : (
            <>
              {upcoming.length > 0 && (
                <>
                  <h2 style={{ fontFamily: F, fontSize: 22, fontWeight: 800, color: INK, marginBottom: 24 }}>
                    {tr('الأحداث القادمة', 'Upcoming events')}
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {upcoming.map((ev) => <EventCard key={ev.slug} event={ev} />)}
                  </div>
                </>
              )}

              {past.length > 0 && (
                <div style={{ marginTop: 48 }}>
                  <h2 style={{ fontFamily: F, fontSize: 18, fontWeight: 700, color: INK2, marginBottom: 20 }}>
                    {tr('أحداث سابقة', 'Past events')}
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, opacity: 0.65 }}>
                    {past.map((ev) => <EventCard key={ev.slug} event={ev} isPast />)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <SiteFooter />
    </>
  );
}

function EventCard({ event, isPast }: { event: KaseetEvent; isPast?: boolean }) {
  const { tr, isEn } = useLang();
  const date  = (isEn && event.date_en) || event.date_ar;
  const time  = (isEn && event.time_en) || event.time_ar;
  const title = (isEn && event.title_en) || event.title;
  const desc  = (isEn && event.description_en) || event.description;
  return (
    <div style={{
      background: 'var(--k-card)', borderRadius: 'var(--k-radius)',
      border: '1px solid rgba(24,32,47,0.08)',
      padding: '20px 24px',
      boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
    }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {/* Date box */}
        <div style={{
          background: isPast ? '#f3f4f6' : honeyMix(12),
          border: `1px solid ${isPast ? '#d1d5db' : honeyMix(38)}`,
          borderRadius: 12, padding: '10px 16px', textAlign: 'center',
          minWidth: 70, flexShrink: 0,
        }}>
          <p style={{
            fontFamily: F, fontWeight: 800, fontSize: 16,
            color: isPast ? '#9ca3af' : HONEY_INK, margin: 0,
          }}>
            {date.split(' ')[0]}
          </p>
          <p style={{
            fontFamily: F, fontSize: 12, color: isPast ? '#9ca3af' : INK2, margin: 0,
          }}>
            {date.split(' ').slice(1).join(' ')}
          </p>
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{
              background: event.isFree ? '#d1fae5' : honeyMix(16),
              color: event.isFree ? '#065f46' : HONEY_INK,
              fontFamily: F, fontSize: 12, fontWeight: 700,
              padding: '2px 10px', borderRadius: 999,
            }}>
              {event.isFree ? tr('مجاناً', 'Free') : tr('مدفوع', 'Paid')}
            </span>
          </div>
          <h3 style={{ fontFamily: F, fontWeight: 800, fontSize: 18, color: INK, margin: '0 0 6px' }}>
            {title}
          </h3>
          <p style={{ fontFamily: F, fontSize: 14, color: INK2, margin: '0 0 6px', lineHeight: 1.7 }}>
            {desc}
          </p>
          <p style={{ fontFamily: F, fontSize: 13, color: INK2, margin: 0 }}>
            <Clock size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4, flexShrink: 0 }} aria-hidden="true" />{time} &nbsp;·&nbsp; <MapPin size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4, flexShrink: 0 }} aria-hidden="true" />{event.location}
          </p>
        </div>

        {/* CTA */}
        {!isPast && event.registerUrl && (
          <a
            href={event.registerUrl}
            target="_blank" rel="noopener noreferrer"
            style={{
              background: GOLD, color: '#121927',
              fontFamily: F, fontWeight: 700, fontSize: 14,
              padding: '10px 22px', borderRadius: 999,
              textDecoration: 'none', flexShrink: 0,
              alignSelf: 'center',
            }}
          >
            {tr('سجّل الآن', 'Enrol now')}
          </a>
        )}
      </div>
    </div>
  );
}
