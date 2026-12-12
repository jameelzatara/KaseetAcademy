import { useEffect, useState } from 'react';
import { useParams } from 'wouter';
import { Globe, Clock, Users, CalendarDays, BookOpen, MapPin, Wifi, Video } from 'lucide-react';

import SiteFooter from '@/components/SiteFooter';
import NotFoundPage from '@/pages/not-found';
import { RouteLoadingState } from '@/components/RouteLoadState';
import { CohortsSection, type ModeConfig } from '@/components/CoursePageLayout';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';

interface ApiCourseDetail {
  slug: string;
  nameAr: string;
  level: string;
  imageUrl: string | null;
  shortDescription: string | null;
  onsiteEnabled: boolean;
  onsitePriceJOD: number | null;
  onsiteHours: number | null;
  onsiteSessions: number | null;
  onsiteCapacity: number | null;
  liveEnabled: boolean;
  livePriceUSD: number | null;
  liveHours: number | null;
  liveSessions: number | null;
  liveCapacity: number | null;
}

const CREAM = '#F4EFE4';
const INK = '#18202F';
const INK2 = '#56617A';
const ACCENT_INK = '#17796B';   // page accent (teal) as text on the always-light cream hero
const HONEY = 'var(--k-honey)';
const HONEY_INK = '#9A6410';
const tealMix = (p: number) => `color-mix(in srgb, var(--k-teal) ${p}%, transparent)`;
const honeyMix = (p: number) => `color-mix(in srgb, var(--k-honey) ${p}%, transparent)`;
const CREAM_LINE = 'rgba(24,32,47,.10)';
const F = 'var(--font-ar)';
const FP = "'Poppins', sans-serif";
const GOLD = '#FFC107';
const TEAL = '#1E7A85';
const ONSITE_BG = `linear-gradient(135deg,${honeyMix(16)} 0%,${honeyMix(7)} 100%)`;
const ONLINE_BG = 'linear-gradient(135deg,rgba(30,122,133,.13) 0%,rgba(0,150,136,.07) 100%)';

const WRAP: React.CSSProperties = {
  maxWidth: 1180, margin: '0 auto',
  paddingInline: 'clamp(16px,4vw,48px)',
};

export default function GenericCoursePage() {
  const params = useParams();
  const slug = params.slug;

  const [course, setCourse] = useState<ApiCourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeMode, setActiveMode] = useState<string>('');
  const { tr } = useLang();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/courses/${slug}`, { cache: 'no-store' })
      .then(res => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data: ApiCourseDetail) => {
        setCourse(data);
        if (data.onsiteEnabled) setActiveMode('onsite');
        else if (data.liveEnabled) setActiveMode('live');
        setError(false);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [slug]);

  usePageMeta({
    title: course?.nameAr ?? tr('دورة أكاديمية كاسيت', 'Kaseet Academy course'),
    description: course?.shortDescription ?? '',
  });

  if (loading) return <RouteLoadingState />;
  if (error || !course) return <NotFoundPage />;

  const modes: ModeConfig[] = [];

  if (course.onsiteEnabled) {
    modes.push({
      key: 'onsite',
      label: tr('حضوري', 'In-person'),
      icon: 'map-pin',
      platform: tr('استوديو كاسيت', 'Kaseet studio'),
      price: course.onsitePriceJOD?.toString() ?? '',
      currency: 'JOD',
      cohortFilter: 'onsite',
      badgeSeats: course.onsiteCapacity ? tr(`${course.onsiteCapacity} مقعد حضوري`, `${course.onsiteCapacity} in-person seats`) : undefined,
      badgeMeetings: course.onsiteSessions ? tr(`${course.onsiteSessions} محاضرات`, `${course.onsiteSessions} sessions`) : undefined,
      badgeHours: course.onsiteHours ? tr(`${course.onsiteHours} ساعة`, `${course.onsiteHours} hours`) : undefined,
      waPhone: '962790234483',
      waMessage: tr(`السلام عليكم، أرغب في التسجيل في دورة ${course.nameAr} (حضوري)`, `Hello, I’d like to enrol in the ${course.nameAr} course (in-person)`),
      accentStyle: 'gold',
    });
  }

  if (course.liveEnabled) {
    modes.push({
      key: 'live',
      label: tr('أونلاين مباشر', 'Live online'),
      icon: 'wifi',
      platform: 'Google Meet',
      price: course.livePriceUSD?.toString() ?? '',
      currency: '$',
      cohortFilter: 'live',
      badgeSeats: course.liveCapacity ? tr(`${course.liveCapacity} مقعد أونلاين`, `${course.liveCapacity} online seats`) : undefined,
      badgeMeetings: course.liveSessions ? tr(`${course.liveSessions} محاضرات`, `${course.liveSessions} sessions`) : undefined,
      badgeHours: course.liveHours ? tr(`${course.liveHours} ساعة`, `${course.liveHours} hours`) : undefined,
      waPhone: '962771052222',
      waMessage: tr(`السلام عليكم، أرغب في التسجيل في دورة ${course.nameAr} (أونلاين مباشر)`, `Hello, I’d like to enrol in the ${course.nameAr} course (live online)`),
      accentStyle: 'teal',
    });
  }

  const activeModeConfig = modes.find(m => m.key === activeMode) ?? modes[0];

  const badges = [
    activeModeConfig?.badgeSeats && { icon: <Users size={16} strokeWidth={1.8} />, label: activeModeConfig.badgeSeats },
    activeModeConfig?.badgeMeetings && { icon: <CalendarDays size={16} strokeWidth={1.8} />, label: activeModeConfig.badgeMeetings },
    activeModeConfig?.badgeHours && { icon: <Clock size={16} strokeWidth={1.8} />, label: activeModeConfig.badgeHours },
    { icon: <Globe size={16} strokeWidth={1.8} />, label: tr('عربي', 'Arabic') },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  const scrollToCohorts = (key: string) => {
    setActiveMode(key);
    setTimeout(() => {
      const el = document.getElementById('cohorts');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <>
      <main>
        <section className="sec--hero" data-nav-theme="light" style={{ background: CREAM, paddingTop: 'clamp(72px,9vw,110px)', paddingBottom: 60 }}>
          <div style={WRAP}>
            <div style={{ marginBottom: 24 }}>
              <PageBreadcrumb
                crumbs={[
                  { label: tr('الرئيسية', 'Home'), href: '/' },
                  { label: tr('الدورات', 'Courses'), href: '/#courses' },
                  { label: course.nameAr },
                ]}
                theme="light"
              />
            </div>

            <div className="ka-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1fr min(400px,38vw)', gap: 'clamp(24px,4vw,56px)', alignItems: 'start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: F, fontSize: 12, fontWeight: 700, color: ACCENT_INK, background: tealMix(13), border: `1px solid ${tealMix(38)}`, borderRadius: 999, padding: '3px 12px' }}>
                    {tr('دورة تدريبية', 'Training course')}
                  </span>
                  <span style={{ fontFamily: F, fontSize: 12, fontWeight: 700, color: INK2, background: 'rgba(24,32,47,.07)', border: `1px solid ${CREAM_LINE}`, borderRadius: 999, padding: '3px 12px' }}>
                    {course.level === 'advanced' ? tr('متقدّم', 'Advanced') : tr('مبتدئ لمتوسط', 'Beginner to intermediate')}
                  </span>
                </div>

                <h1 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(26px,3.8vw,46px)', color: INK, margin: '0 0 16px', lineHeight: 1.2 }}>
                  {course.nameAr}
                </h1>
                
                {course.shortDescription && (
                  <p style={{ fontFamily: F, fontSize: 'clamp(14px,1.5vw,17px)', color: INK2, lineHeight: 1.85, margin: '0 0 28px', maxWidth: 560 }}>
                    {course.shortDescription}
                  </p>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
                  {badges.map(({ icon, label }) => (
                    <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(24,32,47,.07)', border: `1px solid ${CREAM_LINE}`, borderRadius: 999, padding: '6px 13px', fontFamily: F, fontWeight: 700, fontSize: 12.5, color: INK2 }}>
                      <span style={{ color: ACCENT_INK }}>{icon}</span>{label}
                    </span>
                  ))}
                </div>

                <div role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 520 }}>
                  {modes.map(m => {
                    const active = m.key === activeMode;
                    const isGold = m.accentStyle === 'gold';
                    const ModeIcon = m.icon === 'map-pin' ? MapPin : m.icon === 'wifi' ? Wifi : Video;
                    const cardBg = active ? (isGold ? ONSITE_BG : ONLINE_BG) : 'rgba(24,32,47,.03)';
                    const cardBorder = active
                      ? (isGold ? HONEY : 'rgba(30,122,133,.60)')
                      : (isGold ? honeyMix(30) : 'rgba(30,122,133,.24)');
                    const priceColor = active ? (isGold ? GOLD : TEAL) : INK2;
                    const iconBg = active ? (isGold ? HONEY : TEAL) : (isGold ? honeyMix(18) : 'rgba(30,122,133,.14)');
                    const iconColor = active ? (isGold ? INK : '#fff') : (isGold ? HONEY_INK : TEAL);
                    const labelColor = active ? (isGold ? HONEY_INK : TEAL) : INK;
                    const shadow = active ? (isGold ? `0 4px 18px ${honeyMix(30)}` : '0 4px 18px rgba(30,122,133,.16)') : 'none';

                    return (
                      <button key={m.key} role="radio" aria-checked={active}
                        onClick={() => scrollToCohorts(m.key)}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, background: cardBg, border: `2px solid ${cardBorder}`, borderRadius: 14, padding: '14px 18px', cursor: 'pointer', transition: '.22s', boxShadow: shadow }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeContent: 'center', flexShrink: 0, background: iconBg, color: iconColor }}>
                            <ModeIcon size={18} strokeWidth={1.8} />
                          </div>
                          <div style={{ textAlign: 'start' }}>
                            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15, color: labelColor }}>{m.label}</div>
                            <div style={{ fontFamily: F, fontSize: 12, color: INK2, opacity: .7 }}>{m.platform}</div>
                          </div>
                        </div>
                        <div style={{ direction: 'ltr', textAlign: 'left', flexShrink: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                            <span style={{ fontFamily: FP, fontWeight: 900, fontSize: 24, color: priceColor }}>{m.price}</span>
                            {m.currency && <span style={{ fontFamily: F, fontWeight: 600, fontSize: 12, color: INK2 }}>{m.currency}</span>}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {course.imageUrl ? (
                <div style={{ position: 'relative', borderRadius: 'var(--k-radius)', overflow: 'hidden', aspectRatio: '4/5', background: '#e2dcca', boxShadow: '0 24px 64px rgba(24,32,47,.12)' }}>
                  <img src={course.imageUrl} alt={course.nameAr} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{ position: 'relative', borderRadius: 'var(--k-radius)', overflow: 'hidden', aspectRatio: '4/5', background: '#e2dcca', boxShadow: '0 24px 64px rgba(24,32,47,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BookOpen size={48} color={ACCENT_INK} opacity={0.2} />
                </div>
              )}
            </div>
          </div>
        </section>

        {modes.length > 0 && (
          <CohortsSection 
            courseSlug={course.slug} 
            modes={modes} 
            defaultModeKey={activeMode} 
            onModeChange={setActiveMode} 
          />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
