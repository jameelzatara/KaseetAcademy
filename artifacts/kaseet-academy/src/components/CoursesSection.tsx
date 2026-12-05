import { useEffect, useState } from 'react';
import HomeImage from './HomeImage';
import LocalPrice from './LocalPrice';
import { Clock, CheckCircle2, ArrowLeft, Star, MapPin, Wifi, BookOpen } from 'lucide-react';
import { Link } from 'wouter';

import coverYasar       from '@assets/optimized/voiceover-cover-900.webp';
import instructorYasar  from '@assets/optimized/auto/course_01_instructor_1785428932171.webp';
import coverOmar        from '@assets/optimized/course-omar-cover-1200.webp';
import instructorOmar   from '@assets/trainer-omar_1785692015818.jpg';
import coverSohaib      from '@assets/optimized/auto/cover-public-speaking-tedx_1785692401460.webp';
import instructorSohaib from '@assets/optimized/auto/instructor-sohaib_1785692401461.webp';
import coverRana        from '@assets/optimized/arabic-language-cover-900.webp';
import instructorRana   from '@assets/optimized/trainer-rana-900.webp';
import coverPresenter   from '@assets/optimized/presenter-cover-900.webp';
import coverAdvancedVoiceover from '@assets/optimized/voiceover-advanced-cover-1080.webp';

/* ── Tokens ─────────────────────────────────────────────── */
const NAVY    = '#2C374B';
const GOLD    = '#FFC107';
const CARD_BG = '#313d54';
const OFF     = 'rgba(252,251,251,0.96)';
const F       = "'Tajawal', sans-serif";
const FP      = "'Poppins', sans-serif";
const WA_NUM  = '962771052222';

function waLink(title: string) {
  return `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`السلام عليكم، أرغب في التسجيل في دورة: ${title}`)}`;
}

/* ── Live course data from the DB (GET /api/courses) ─────── */
// These courses have their own dedicated section (TracksSection) — never
// show them again here even if they're active in the courses table.
const EXCLUDED_FROM_GRID = new Set(['masar-soti', 'masar-khataba', 'masar-elami', 'voiceover', 'public-speaking']);

interface ApiCourse {
  slug: string;
  nameAr: string;
  level: string;
  imageUrl: string | null;
  shortDescription: string | null;
  isFeatured: boolean;
  displayOrder: number;
  onsiteEnabled: boolean;
  onsitePriceJOD: number | null;
  onsiteHours: number | null;
  onsiteSessions: number | null;
  liveEnabled: boolean;
  livePriceUSD: number | null;
  liveHours: number | null;
  liveSessions: number | null;
}

function useLiveCourses() {
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  useEffect(() => {
    fetch('/api/courses')
      .then(r => (r.ok ? r.json() : null))
      .then((d: { courses: ApiCourse[] } | null) => { if (d) setCourses(d.courses); })
      .catch(() => {/* API unavailable — fall back to static content below */});
  }, []);
  return courses;
}

/** "حضوري في عمّان · ومباشر تفاعلي (Online LIVE)" style pill, computed from mode availability. */
function modeBadge(c: Pick<ApiCourse, 'onsiteEnabled' | 'liveEnabled'>, joined: boolean): string {
  if (c.onsiteEnabled && c.liveEnabled) return joined ? 'حضوري في عمّان · ومباشر تفاعلي (Online LIVE)' : 'حضوري ومباشر تفاعلي (Online LIVE)';
  if (c.liveEnabled) return 'مباشر تفاعلي (Online LIVE)';
  if (c.onsiteEnabled) return 'حضوري في عمّان';
  return '';
}

/** "من 218 د.أ" / "$150" / "218 د.أ · $150" style price line for grid cards. */
function priceLine(c: ApiCourse): string {
  const parts: string[] = [];
  if (c.onsiteEnabled && c.onsitePriceJOD != null) parts.push(`${c.onsitePriceJOD} د.أ`);
  if (c.liveEnabled && c.livePriceUSD != null) parts.push(`$${c.livePriceUSD}`);
  return parts.join(' · ');
}

/** "16 ساعة / 8 جلسات" — prefers onsite hours, falls back to live. */
function durationLine(c: ApiCourse): string {
  const hours = c.onsiteEnabled ? c.onsiteHours : c.liveHours;
  const sessions = c.onsiteEnabled ? c.onsiteSessions : c.liveSessions;
  if (hours == null) return '';
  return sessions != null ? `${hours} ساعة / ${sessions} جلسات` : `${hours} ساعة`;
}

/* ── Featured card data (static fallback until the live fetch resolves) ── */
const FEATURED = {
  slug:        'voiceover',
  searchData:  'أساسيات التعليق والأداء الصوتي يسار عبده حضوري عمان المرحلة التأسيسية voice over',
  type:        'حضوري في عمّان (استوديو كاسيت) · ومباشر تفاعلي (Online LIVE)',
  level:       'المرحلة التأسيسية',
  title:       'أساسيات التعليق والأداء الصوتي',
  desc:        'منهج متكامل لبناء أداء صوتي احترافي من الصفر — من ضبط مخارج الحروف والتحكم بالتنفس والطبقات الصوتية، إلى بناء ملفك الصوتي الجاهز لسوق العمل. متوفّرة حضورياً في عمّان ومباشر تفاعلي (Online LIVE).',
  trainers: [
    { photo: instructorYasar, name: 'يسار عبده' },
    { photo: instructorRana,  name: 'رنا العزام' },
    { photo: instructorOmar,  name: 'عمر الدرابكة' },
  ],
  trainerLine: 'يسار عبده · رنا العزام · عمر الدرابكة',
  onsiteDuration: '16 ساعة (8 لقاءات)',
  liveDuration:   '12 ساعة (6 لقاءات)',
  cover:   coverYasar,
  imgPos:  'center 25%',
};

/* ── Grid card type ─────────────────────────────────────── */
interface GCard {
  slug:       string;
  title:      string;
  badge:      string;
  cover:      string;
  imgPos:     string;
  instructor: { name: string; role: string; photo: string };
  price:      string;
  /** Numeric prices for the visitor's-currency hint (in-person JOD preferred). */
  priceJOD?:  number | null;
  priceUSD?:  number | null;
  duration:   string;
  searchData: string;
  outcomes:   string[];
  route?:     string;     // when set, CTA links to the detail page
}

const GRID: GCard[] = [
  {
    slug:     'voiceover-advanced',
    title:    'التعليق الصوتي · المسار المتقدّم',
    badge:    'حضوري ومباشر تفاعلي (Online LIVE)',
    cover:    coverAdvancedVoiceover,
    imgPos:   'center 32%',
    instructor: { name: 'أ. عمر الدرابكة', role: 'معلّق صوتي ومدرب أداء', photo: instructorOmar },
    price:    '250 د.أ · $350',
    duration: '16 ساعة / 8 جلسات',
    searchData: 'التعليق الصوتي المسار المتقدم عمر الدرابكة يسار عبده voice over',
    outcomes: [
      'تلوين النبرة وأداء الشخصيات والدوبلاج.',
      'إتقان التعليق الوثائقي والإعلان التجاري.',
      'ديمو ريل احترافي منتَج ومهندَس للعملاء والوكالات.',
    ],
    route: '/courses/voiceover-advanced',
  },
  {
    slug:     'presenter',
    title:    'الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي',
    badge:    'حضوري في عمّان',
    cover:    coverPresenter,
    imgPos:   'center 42%',
    instructor: { name: 'أ. رنا محمد العزام', role: 'إعلامية ومدربة أداء ومختصة تحرير لغوي', photo: instructorRana },
    price:    '250 د.أ',
    duration: '16 ساعة / 8 جلسات',
    searchData: 'المذيع المحترف الاعلامي رنا العزام تحرير صحفي اعلام رقمي',
    outcomes: [
      'إنتاج تقرير صحفي متكامل بمعايير غرف الأخبار العالمية.',
      'تقديم احترافي أمام الكاميرا مقيّم من المدربة.',
      'شهادة رسمية معتمدة من كاسيت أكاديمي وتطبيق وجيز.',
    ],
    route: '/courses/presenter',
  },
  {
    slug:     'arabic-language',
    title:    'تمكين اللغة العربية وفنون التحرير اللغوي',
    badge:    'مباشر تفاعلي (Online LIVE)',
    cover:    coverRana,
    imgPos:   'center 42%',
    instructor: { name: 'أ. رنا محمد العزام', role: 'إعلامية ومختصة تحرير لغوي', photo: instructorRana },
    price:    '$150',
    duration: '12 ساعة / 6 جلسات',
    searchData: 'تمكين اللغة العربية التحرير اللغوي نحو صرف تدقيق رنا العزام',
    outcomes: [
      'كتابة عربية سليمة خالية من أخطاء النحو والإملاء.',
      'حقيبة مرجعية رقمية للقواعد النحوية والإملائية.',
      'شهادة رسمية معتمدة من تطبيق وجيز وأكاديمية كاسيت.',
    ],
    route: '/courses/arabic-language',
  },
  {
    slug:     'public-speaking',
    title:    'فن الخطابة والإلقاء الجماهيري المؤثر',
    badge:    'حضوري ومباشر تفاعلي (Online LIVE)',
    cover:    coverSohaib,
    imgPos:   'center',
    instructor: { name: 'د. صهيب الخوالدة', role: 'خبير خطابة وتواصل قيادي', photo: instructorSohaib },
    price:    'من 180 د.أ',
    duration: '16 ساعة / 8 جلسات',
    searchData: 'فن الخطابة الالقاء الجماهيري صهيب الخوالدة public speaking قيادة',
    outcomes: [
      'فيديو خطاب احترافي كامل مصوَّر أمام جمهور حقيقي.',
      'تقرير فردي لهويتك الخطابية وخريطة تطوير.',
      'شهادة رسمية معتمدة من تطبيق وجيز وأكاديمية كاسيت.',
    ],
    route: '/courses/public-speaking',
  },
];

/* ── Grid card sub-component ────────────────────────────── */
function GridCard({ card, hidden }: { card: GCard; hidden: boolean }) {
  const [hov, setHov] = useState(false);

  return (
    <article
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display:       hidden ? 'none' : 'flex',
        flexDirection: 'column',
        position:      'relative',
        background:    CARD_BG,
        border:        '1px solid rgba(255,255,255,0.10)',
        borderRadius:  18,
        overflow:      'hidden',
        willChange:    'transform',
        boxShadow:     hov
          ? '0 20px 48px rgba(0,0,0,0.45), 0 0 0 1.5px rgba(255,193,7,0.50)'
          : '0 12px 30px rgba(0,0,0,0.35)',
        transform:  hov ? 'translateY(-5px)' : 'translateY(0)',
        transition: 'transform 0.28s ease, box-shadow 0.28s ease',
      }}
    >
      {/* ── Image area ── */}
      <div style={{
        position: 'relative', aspectRatio: '4/3',
        overflow: 'hidden', background: '#26303f', flexShrink: 0,
      }}>
        {card.cover ? (
          <HomeImage
            src={card.cover}
            alt={card.title}
            loading="lazy"
            decoding="async"
            style={{
              width: '100%', height: '100%',
              objectFit: 'cover', objectPosition: card.imgPos, display: 'block',
            }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center' }} aria-hidden="true">
            <BookOpen size={42} color={GOLD} opacity={0.3} />
          </div>
        )}
        {/* bottom fade */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(180deg, transparent 40%, rgba(30,38,54,0.55) 100%)',
        }} />
        {/* badge */}
        <span style={{
          position: 'absolute', top: 11, right: 11,
          fontFamily: F, fontWeight: 700, fontSize: 10.5,
          color: '#fff', background: 'rgba(20,26,38,0.70)',
          border: '1px solid rgba(255,193,7,0.40)',
          padding: '5px 11px', borderRadius: 999,
          backdropFilter: 'blur(4px)',
        }}>
          {card.badge}
        </span>
      </div>

      {/* ── Card body ── */}
      <div style={{
        padding: '14px 15px 15px', display: 'flex', flexDirection: 'column',
        gap: 11, flex: 1, textAlign: 'right', direction: 'rtl',
      }}>
        <h4 style={{
          fontFamily: F, fontWeight: 800, fontSize: 15,
          color: OFF, lineHeight: 1.45, margin: 0, minHeight: 44,
        }}>
          {card.title}
        </h4>

        {/* instructor */}
        {(card.instructor.photo || card.instructor.name) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {card.instructor.photo && (
              <HomeImage
                src={card.instructor.photo}
                alt={card.instructor.name}
                loading="lazy"
                decoding="async"
                style={{
                  width: 34, height: 34, borderRadius: '50%',
                  objectFit: 'cover', objectPosition: 'center top',
                  border: '1.5px solid rgba(255,193,7,0.45)', flexShrink: 0,
                }}
              />
            )}
            <div>
              <b style={{ display: 'block', fontFamily: F, fontWeight: 700, fontSize: 12, color: OFF }}>
                {card.instructor.name}
              </b>
              {card.instructor.role && (
                <span style={{ fontFamily: F, fontSize: 10, color: 'rgba(252,251,251,0.55)' }}>
                  {card.instructor.role}
                </span>
              )}
            </div>
          </div>
        )}

        {/* price + duration */}
        <div style={{
          marginTop: 'auto', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 11,
        }}>
          <span style={{ fontFamily: FP, fontWeight: 800, fontSize: 15, color: GOLD, display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
            {card.price}
            <LocalPrice jod={card.priceJOD ?? null} usd={card.priceJOD != null ? null : (card.priceUSD ?? null)} style={{ color: 'rgba(252,251,251,0.7)', opacity: 1 }} />
          </span>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontFamily: F, fontSize: 12, color: 'rgba(252,251,251,0.60)',
          }}>
            {card.duration}
            <Clock size={14} style={{ flexShrink: 0 }} />
          </span>
        </div>

        {/* ── Persistent CTA — always visible (especially for touch/mobile) ── */}
        {card.route ? (
          <Link
            href={card.route}
            className="grid-card-cta"
            style={{
              display: 'block', width: '100%', textAlign: 'center',
              background: GOLD, color: NAVY,
              borderRadius: 10, padding: '11px 0',
              fontFamily: F, fontWeight: 800, fontSize: 13.5,
              textDecoration: 'none',
              boxShadow: '0 6px 18px rgba(255,193,7,0.28)',
              minHeight: 44,
            }}
          >
            تفاصيل الدورة والمواعيد <ArrowLeft size={13} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
          </Link>
        ) : (
          <a
            href={waLink(card.title)}
            target="_blank" rel="noopener noreferrer"
            className="grid-card-cta"
            style={{
              display: 'block', width: '100%', textAlign: 'center',
              background: GOLD, color: NAVY,
              border: 'none', borderRadius: 10, padding: '11px 0',
              fontFamily: F, fontWeight: 800, fontSize: 13.5,
              cursor: 'pointer', textDecoration: 'none',
              boxShadow: '0 6px 18px rgba(255,193,7,0.28)',
              minHeight: 44,
            }}
          >
            تفاصيل الدورة والمواعيد <ArrowLeft size={13} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
          </a>
        )}
      </div>

      {/* ── Hover overlay ── */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 2,
        background: 'linear-gradient(180deg, rgba(22,30,46,0.97) 0%, rgba(14,20,34,0.99) 100%)',
        opacity:    hov ? 1 : 0,
        visibility: hov ? 'visible' : 'hidden',
        transition: 'opacity 0.28s',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        gap: 15, padding: 20, textAlign: 'right', direction: 'rtl',
      }}>
        <ul style={{
          listStyle: 'none', padding: 0, margin: 0,
          display: 'flex', flexDirection: 'column', gap: 13,
        }}>
          {card.outcomes.map((o, i) => (
            <li key={i} style={{
              display: 'flex', gap: 9,
              fontFamily: F, fontWeight: 500, fontSize: 12.5,
              color: 'rgba(252,251,251,0.92)', lineHeight: 1.6,
            }}>
              <CheckCircle2 size={14} color={GOLD} style={{ flexShrink: 0 }} />
              {o}
            </li>
          ))}
        </ul>
        {card.route ? (
          <Link
            href={card.route}
            style={{
              display: 'block', width: '100%', textAlign: 'center',
              background: GOLD, color: NAVY,
              borderRadius: 10, padding: '12px 0',
              fontFamily: F, fontWeight: 800, fontSize: 13.5,
              textDecoration: 'none',
              boxShadow: '0 8px 20px rgba(255,193,7,0.30)',
            }}
          >
            تفاصيل الدورة والمواعيد <ArrowLeft size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
          </Link>
        ) : (
          <a
            href={waLink(card.title)}
            target="_blank" rel="noopener noreferrer"
            style={{
              display: 'block', width: '100%', textAlign: 'center',
              background: GOLD, color: NAVY,
              border: 'none', borderRadius: 10, padding: '12px 0',
              fontFamily: F, fontWeight: 800, fontSize: 13.5,
              cursor: 'pointer', textDecoration: 'none',
              boxShadow: '0 8px 20px rgba(255,193,7,0.30)',
            }}
          >
            تفاصيل الدورة والمواعيد <ArrowLeft size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
          </a>
        )}
      </div>
    </article>
  );
}

/* ── Main section export ─────────────────────────────────── */
export default function CoursesSection() {
  const [featHov, setFeatHov] = useState(false);
  const liveCourses = useLiveCourses();
  const liveBySlug = new Map(liveCourses.map(c => [c.slug, c]));

  // Featured hero: whichever active course has isFeatured=true (lowest
  // displayOrder wins if more than one); falls back to the static default
  // (voiceover) until the API responds or if nothing is flagged featured.
  const eligible = liveCourses.filter(c => !EXCLUDED_FROM_GRID.has(c.slug));
  const liveFeaturedSlug = eligible
    .filter(c => c.isFeatured)
    .sort((a, b) => a.displayOrder - b.displayOrder)[0]?.slug ?? FEATURED.slug;
  const liveFeatured = liveBySlug.get(liveFeaturedSlug);

  const featuredIsCurated = liveFeatured?.slug === FEATURED.slug;
  const featured = liveFeatured ? {
    ...FEATURED,
    slug:  liveFeatured.slug,
    title: liveFeatured.nameAr,
    level: liveFeatured.level === 'advanced' ? 'المستوى المتقدّم' : 'مبتدئ إلى متوسط',
    desc:  liveFeatured.shortDescription ?? (featuredIsCurated ? FEATURED.desc : ''),
    type:  modeBadge(liveFeatured, true) || (featuredIsCurated ? FEATURED.type : ''),
    cover: featuredIsCurated && (!liveFeatured.imageUrl || liveFeatured.imageUrl === '/course-covers/voiceover.jpg')
      ? FEATURED.cover
      : liveFeatured.imageUrl ?? '',
    imgPos: featuredIsCurated ? FEATURED.imgPos : 'center',
    trainers: featuredIsCurated ? FEATURED.trainers : [],
    trainerLine: featuredIsCurated ? FEATURED.trainerLine : '',
    onsiteEnabled:  liveFeatured.onsiteEnabled,
    liveEnabled:    liveFeatured.liveEnabled,
    onsitePrice:    liveFeatured.onsitePriceJOD,
    livePrice:      liveFeatured.livePriceUSD,
    onsiteDuration: durationLine({ ...liveFeatured, onsiteEnabled: true, liveEnabled: false }) || (featuredIsCurated ? FEATURED.onsiteDuration : ''),
    liveDuration:   durationLine({ ...liveFeatured, onsiteEnabled: false, liveEnabled: true }) || (featuredIsCurated ? FEATURED.liveDuration : ''),
  } : { ...FEATURED, onsiteEnabled: true, liveEnabled: true, onsitePrice: 216, livePrice: 150 };

  // Grid: all active, non-excluded courses (the hero's course included, same
  // as the original static design), ordered by admin-set display order.
  // Deliberately NOT excluding the featured slug — doing so caused a grid
  // card to disappear the instant the live fetch resolved (layout shift).
  const gridSlugs = liveCourses.length
    ? eligible.filter(c => c.slug !== 'voiceover').slice().sort((a, b) => a.displayOrder - b.displayOrder).map(c => c.slug)
    : GRID.filter(c => !EXCLUDED_FROM_GRID.has(c.slug)).map(c => c.slug);
  const grid: GCard[] = gridSlugs.map(slug => {
    const base = GRID.find(c => c.slug === slug);
    const live = liveBySlug.get(slug);
    if (!live) return base ?? null;
    return {
      ...(base ?? {
        slug, imgPos: 'center', instructor: { name: '', role: '', photo: '' },
        searchData: live.nameAr, outcomes: [],
      }),
      title:    live.nameAr,
      // Curated cards can supply a specific campaign image. Keep that artwork
      // ahead of a generic image left on the course record.
      cover:    base?.cover ?? live.imageUrl ?? '',
      badge:    modeBadge(live, false) || base?.badge || '',
      price:    priceLine(live) || base?.price || '',
      priceJOD: live.onsiteEnabled ? live.onsitePriceJOD : null,
      priceUSD: live.liveEnabled ? live.livePriceUSD : null,
      duration: durationLine(live) || base?.duration || '',
      route:    `/courses/${live.slug}`,
    };
  }).filter((c): c is GCard => c !== null);

  return (
    <section id="courses" className="sec sec--courses section-block relative overflow-hidden">
      {/* ── VU meter bar geometry (left edge) ── */}
      <div className="geo" aria-hidden="true">
        <svg viewBox="0 0 180 280" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{position:'absolute',left:'1%',bottom:0,width:'7%',minWidth:52,height:'auto'}}>
          {[
            { h:140, x:0,   c:'rgba(255,193,7,.22)' },
            { h:192, x:24,  c:'rgba(255,193,7,.18)' },
            { h:100, x:48,  c:'rgba(255,193,7,.15)' },
            { h:232, x:72,  c:'rgba(255,193,7,.22)' },
            { h:162, x:96,  c:'rgba(255,193,7,.15)' },
            { h:118, x:120, c:'rgba(74,130,196,.18)' },
            { h:202, x:144, c:'rgba(74,130,196,.14)' },
          ].map(({ h, x, c }, i) => (
            <rect key={i} x={x} y={280 - h} width={18} height={h} rx={3} fill={c}/>
          ))}
        </svg>
      </div>

      {/* subtle top glow */}
      <div className="absolute pointer-events-none" style={{
        top: -60, left: '50%', transform: 'translateX(-50%)',
        width: '70%', height: 200,
        background: 'radial-gradient(ellipse at top, rgba(255,193,7,0.08) 0%, transparent 70%)',
      }} />

      {/* ── inner container ── */}
      <div className="relative z-10 mx-auto" style={{
        maxWidth: 1120,
        padding: '0 clamp(16px,4vw,40px)',
      }}>

        {/* ── Header ── */}
        <header style={{ textAlign: 'right', marginBottom: 30, direction: 'rtl' }}>
          <h2 style={{
            fontFamily: F, fontWeight: 900,
            fontSize: 'clamp(28px,4.6vw,50px)',
            color: OFF, lineHeight: 1.25, margin: 0,
          }}>
            دوراتنا <span style={{ color: GOLD }}>المتميّزة</span>
          </h2>
          <p style={{
            fontFamily: F, fontWeight: 500,
            fontSize: 'clamp(14px,1.8vw,18px)',
            color: 'rgba(252,251,251,0.72)',
            marginTop: 14, maxWidth: 660, marginInlineStart: 0, lineHeight: 1.8,
          }}>
            في عمّان أو أونلاين مباشرة، بمجموعات صغيرة تضمن لك وقتاً حقيقياً أمام الميكروفون.
          </p>

        </header>

        {/* ── Featured (hero) card ── */}
        <article
          onMouseEnter={() => setFeatHov(true)}
          onMouseLeave={() => setFeatHov(false)}
          style={{
            display:  'grid',
            gridTemplateColumns: '1.05fr 1fr',
            direction: 'rtl',
            background: CARD_BG,
            border: '1px solid rgba(255,255,255,0.10)',
            borderRadius: 22, overflow: 'hidden',
            boxShadow: featHov
              ? '0 28px 66px rgba(0,0,0,0.50)'
              : '0 20px 50px rgba(0,0,0,0.40)',
            transform: featHov ? 'translateY(-4px)' : 'translateY(0)',
            transition: 'transform 0.35s, box-shadow 0.35s',
            marginBottom: 24,
          }}
          className="course-hero-card course-featured"
        >
          {/* ── text column (right in RTL) ── */}
          <div style={{
            padding: 'clamp(22px,3vw,38px)',
            display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'right',
          }}>
            {/* type pill */}
            <span style={{
              alignSelf: 'flex-start',
              fontFamily: F, fontWeight: 700, fontSize: 12.5, color: GOLD,
              background: 'rgba(255,193,7,0.10)',
              border: '1px solid rgba(255,193,7,0.35)',
              borderRadius: 999, padding: '7px 15px',
            }}>
              {featured.type}
            </span>

            {/* level */}
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: 'rgba(252,251,251,0.60)' }}>
              {featured.level}
            </span>

            {/* title */}
            <h3 style={{
              fontFamily: F, fontWeight: 900,
              fontSize: 'clamp(22px,3vw,34px)',
              color: OFF, lineHeight: 1.3, margin: 0,
            }}>
              {featured.title}
            </h3>

            {/* description */}
            <p style={{
              fontFamily: F, fontWeight: 500,
              fontSize: 'clamp(13.5px,1.5vw,16px)',
              color: 'rgba(252,251,251,0.74)', lineHeight: 1.9, margin: 0,
            }}>
              {featured.desc}
            </p>

            {/* trainer row — overlapping avatars */}
            {featured.trainers.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 2 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                  {featured.trainers.map((t, i) => (
                    <HomeImage
                      key={i}
                      src={t.photo}
                      alt={t.name}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: 46, height: 46, borderRadius: '50%',
                        objectFit: 'cover', objectPosition: 'center top',
                        border: '2px solid #313d54',
                        boxShadow: '0 3px 10px rgba(0,0,0,0.45)',
                        marginInlineStart: i > 0 ? -14 : 0,
                        flexShrink: 0,
                      }}
                    />
                  ))}
                </div>
                <div>
                  <b style={{ display: 'block', fontFamily: F, fontWeight: 700, fontSize: 15, color: OFF }}>
                    بإشراف نخبة من أفضل المدربين
                  </b>
                  <span style={{ fontFamily: F, fontSize: 12.5, color: 'rgba(252,251,251,0.60)' }}>
                    {featured.trainerLine}
                  </span>
                </div>
              </div>
            )}

            {/* footer: mode rows + CTA */}
            <div style={{
              marginTop: 'auto', paddingTop: 16,
              borderTop: '1px solid rgba(255,255,255,0.10)',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
              gap: 14, flexWrap: 'wrap',
            }}>
              {/* dual-mode display */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* حضوري */}
                {featured.onsiteEnabled && featured.onsitePrice != null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontFamily: F, fontWeight: 700, fontSize: 12.5,
                      color: 'rgba(252,251,251,0.70)',
                    }}>
                      <MapPin size={14} color={GOLD} />
                      حضوري
                    </span>
                    {featured.onsiteDuration && (
                      <span style={{ fontFamily: F, fontSize: 12, color: 'rgba(252,251,251,0.50)' }}>
                        {featured.onsiteDuration}
                      </span>
                    )}
                    <b style={{ fontFamily: FP, fontWeight: 800, fontSize: 15, color: GOLD }}>
                      {featured.onsitePrice} <small style={{ fontSize: 11, fontFamily: F }}>د.أ</small>
                    </b>
                    <LocalPrice jod={featured.onsitePrice} style={{ color: 'rgba(252,251,251,0.7)', opacity: 1 }} />
                  </div>
                )}
                {/* مباشر تفاعلي */}
                {featured.liveEnabled && featured.livePrice != null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontFamily: F, fontWeight: 700, fontSize: 12.5,
                      color: 'rgba(252,251,251,0.70)',
                    }}>
                      <Wifi size={14} color={GOLD} />
                      مباشر تفاعلي (Online LIVE)
                    </span>
                    {featured.liveDuration && (
                      <span style={{ fontFamily: F, fontSize: 12, color: 'rgba(252,251,251,0.50)' }}>
                        {featured.liveDuration}
                      </span>
                    )}
                    <b style={{ fontFamily: FP, fontWeight: 800, fontSize: 15, color: GOLD }}>
                      {featured.livePrice} <small style={{ fontSize: 11, fontFamily: F }}>$</small>
                    </b>
                    <LocalPrice usd={featured.livePrice} style={{ color: 'rgba(252,251,251,0.7)', opacity: 1 }} />
                  </div>
                )}
              </div>

              {/* CTA */}
              <Link
                href={`/courses/${featured.slug}`}
                style={{
                  background: GOLD, color: NAVY,
                  borderRadius: 11, padding: '12px 30px',
                  fontFamily: F, fontWeight: 800, fontSize: 15,
                  cursor: 'pointer', textDecoration: 'none',
                  boxShadow: '0 8px 22px rgba(255,193,7,0.32)',
                  transition: 'transform 0.2s',
                  display: 'inline-block', whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => (e.currentTarget.style.transform = 'none')}
              >
                تفاصيل الدورة والمواعيد <ArrowLeft size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
              </Link>
            </div>
          </div>

          {/* ── image column (left in RTL) ── */}
          <div style={{ position: 'relative', minHeight: 330 }} className="ch-media-col">
            {featured.cover ? (
              <HomeImage
                src={featured.cover}
                alt={featured.title}
                loading="lazy"
                decoding="async"
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%',
                  objectFit: 'cover', objectPosition: featured.imgPos ?? 'center top',
                  display: 'block',
                }}
              />
            ) : (
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: '#26303f' }} aria-hidden="true">
                <BookOpen size={64} color={GOLD} opacity={0.28} />
              </div>
            )}
            {/* gradient fade toward text (rightward in RTL) */}
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none',
              background: 'linear-gradient(to right, rgba(49,61,84,0.05) 0%, rgba(49,61,84,0.88) 94%)',
            }} />
            {/* "الأكثر طلباً" badge */}
            <span style={{
              position: 'absolute', top: 16, left: 16, zIndex: 1,
              fontFamily: F, fontWeight: 800, fontSize: 12,
              color: NAVY, background: GOLD,
              padding: '7px 14px', borderRadius: 999,
              boxShadow: '0 6px 16px rgba(255,193,7,0.40)',
            }}>
              <Star size={11} fill={NAVY} color={NAVY} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineEnd: 4 }} /> الأكثر طلباً
            </span>
          </div>
        </article>

        {/* ── Course grid: one column per course (up to 4), so the row always fills the width ── */}
        <div
          className="courses-grid-4"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, Math.min(grid.length, 4))}, minmax(0,1fr))`, gap: 18 }}
        >
          {grid.map((card, i) => (
            <GridCard
              key={i}
              card={card}
              hidden={false}
            />
          ))}

        </div>

        {/* ── Not sure which course? → free advice on WhatsApp (there is no all-courses page) ── */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 36 }}>
          <a
            href={`https://wa.me/962771052222?text=${encodeURIComponent('مرحباً، أحتاج مساعدة في اختيار الدورة المناسبة لي')}`}
            target="_blank" rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              fontFamily: F, fontWeight: 600, fontSize: 15.5,
              height: 50, padding: '0 32px', borderRadius: 14,
              color: 'rgba(252,251,251,0.62)',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.16)',
              textDecoration: 'none',
              transition: 'color .22s, border-color .22s, background .22s',
            }}
            onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
              color: GOLD, borderColor: 'rgba(255,193,7,0.40)', background: 'rgba(255,255,255,0.04)',
            })}
            onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
              color: 'rgba(252,251,251,0.62)', borderColor: 'rgba(255,255,255,0.16)', background: 'transparent',
            })}
          >
            محتار أي دورة تناسبك؟ استشر ياقوت مجاناً
          </a>
        </div>
      </div>

      {/* scoped responsive + placeholder colour */}
      <style>{`
        .course-hero-card:hover { cursor: default; }
        /* On desktop, the persistent CTA is hidden in favour of the hover overlay */
        @media (hover: hover) and (pointer: fine) {
          .grid-card-cta { display: none !important; }
        }
        @media (max-width: 900px) {
          .course-hero-card { grid-template-columns: 1fr !important; }
          .ch-media-col    { min-height: 220px !important; order: -1; }
          .courses-grid-4  { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
          /* An odd last card sits centred under the pair instead of alone on one side. */
          .courses-grid-4 > :last-child:nth-child(odd) { grid-column: 1 / -1; justify-self: center; width: calc(50% - 9px); }
        }
        @media (max-width: 560px) {
          .courses-grid-4 { grid-template-columns: 1fr !important; }
          .courses-grid-4 > :last-child:nth-child(odd) { width: auto; justify-self: stretch; }
          /* Ensure hover overlay doesn't show on touch-only devices */
          .grid-card-cta { display: block !important; }
        }
        input[placeholder]::placeholder { color: rgba(255,255,255,0.45); }
      `}</style>
    </section>
  );
}
