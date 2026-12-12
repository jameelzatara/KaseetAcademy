import { useEffect, useState } from 'react';
import HomeImage from './HomeImage';
import { SwitchingPrice } from './LocalPrice';
import { Clock, CheckCircle2, ArrowLeft, ArrowRight, Star, MapPin, Wifi, BookOpen } from 'lucide-react';
import { Link } from 'wouter';
import { useLang } from '@/i18n/LanguageContext';
import './course-poster.css';

import instructorYasar  from '@assets/optimized/auto/course_01_instructor_1785428932171.webp';
import coverOmar        from '@assets/optimized/course-omar-cover-1200.webp';
import instructorOmar   from '@assets/trainer-omar_1785692015818.jpg';
import coverRana        from '@assets/optimized/arabic-language-cover-900.webp';
import instructorRana   from '@assets/optimized/trainer-rana-900.webp';
import coverPresenter   from '@assets/optimized/presenter-cover-900.webp';
import coverAdvancedVoiceover from '@assets/optimized/voiceover-advanced-cover-1080.webp';

/* ── Tokens ─────────────────────────────────────────────── */
const NAVY    = '#2C374B';             // text on gold buttons (both themes)
const GOLD    = '#FFC107';             // fills, icons
const GOLD_T  = 'var(--k-gold-text)';  // gold used as text
// Card colours switch with the theme through CSS vars set in the <style> block below.
const OFF     = 'rgb(var(--k-fg) / 0.96)';
const F       = 'var(--font-ar)';
const FP      = "'Poppins', sans-serif";
const WA_NUM  = '962771052222';

function waLink(title: string, isEn = false) {
  const msg = isEn
    ? `Hello, I would like to enrol in the course: ${title}`
    : `السلام عليكم، أرغب في التسجيل في دورة: ${title}`;
  return `https://wa.me/${WA_NUM}?text=${encodeURIComponent(msg)}`;
}

/** Forward arrow: points left in Arabic, right in English. */
function Fwd({ size }: { size: number }) {
  const { isEn } = useLang();
  const Icon = isEn ? ArrowRight : ArrowLeft;
  return <Icon size={size} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />;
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

/** "حضوري في عمّان · مباشر عن بُعد" style pill, computed from mode availability. */
function modeBadge(c: Pick<ApiCourse, 'onsiteEnabled' | 'liveEnabled'>, joined: boolean, isEn = false): string {
  if (isEn) {
    if (c.onsiteEnabled && c.liveEnabled) return joined ? 'In person in Amman · or live remote' : 'In Amman or live remote';
    if (c.liveEnabled) return 'Live remote';
    if (c.onsiteEnabled) return 'In person in Amman';
    return '';
  }
  if (c.onsiteEnabled && c.liveEnabled) return joined ? 'حضوري في عمّان · مباشر عن بُعد' : 'حضوري في عمّان أو مباشر عن بُعد';
  if (c.liveEnabled) return 'مباشر عن بُعد';
  if (c.onsiteEnabled) return 'حضوري في عمّان';
  return '';
}

/** "من 218 د.أ" / "$150" / "218 د.أ · $150" style price line for grid cards. */
function priceLine(c: ApiCourse, isEn = false): string {
  const parts: string[] = [];
  if (c.onsiteEnabled && c.onsitePriceJOD != null) parts.push(isEn ? `${c.onsitePriceJOD} JOD` : `${c.onsitePriceJOD} د.أ`);
  if (c.liveEnabled && c.livePriceUSD != null) parts.push(`$${c.livePriceUSD}`);
  return parts.join(' · ');
}

/** "16 ساعة / 8 جلسات" — prefers onsite hours, falls back to live. */
function durationLine(c: ApiCourse, isEn = false): string {
  const hours = c.onsiteEnabled ? c.onsiteHours : c.liveHours;
  const sessions = c.onsiteEnabled ? c.onsiteSessions : c.liveSessions;
  if (hours == null) return '';
  if (isEn) return sessions != null ? `${hours} hrs / ${sessions} sessions` : `${hours} hrs`;
  return sessions != null ? `${hours} ساعة / ${sessions} جلسات` : `${hours} ساعة`;
}

/* ── Featured card data (static fallback until the live fetch resolves) ── */
const FEATURED = {
  slug:        'voiceover',
  searchData:  'أساسيات التعليق والأداء الصوتي يسار عبده حضوري عمان المرحلة التأسيسية voice over',
  type:        'حضوري في عمّان (استوديو كاسيت) · مباشر عن بُعد',
  level:       'المرحلة التأسيسية',
  title:       'أساسيات التعليق والأداء الصوتي',
  desc:        'منهج متكامل لبناء أداء صوتي احترافي من الصفر — من ضبط مخارج الحروف والتحكم بالتنفس والطبقات الصوتية، إلى بناء ملفك الصوتي الجاهز لسوق العمل. متوفّرة حضورياً في عمّان أو مباشرةً عن بُعد.',
  trainers: [
    { photo: instructorYasar, name: 'يسار عبده' },
    { photo: instructorRana,  name: 'رنا العزام' },
    { photo: instructorOmar,  name: 'عمر الدرابكة' },
  ],
  trainerLine: 'يسار عبده · رنا العزام · عمر الدرابكة',
  onsiteDuration: '16 ساعة (8 لقاءات)',
  liveDuration:   '12 ساعة (6 لقاءات)',
  // Landscape crop of the full-resolution group photo (the old portrait copy was stretched and blurry).
  cover:   '/img/courses/voiceover-featured-1800.webp',
  imgPos:  'center 40%',
};

/* English copy for the featured card (same slug) */
const FEATURED_EN = {
  type:        'In person in Amman (Kaseet Studio) · or live remote',
  level:       'Foundation stage',
  title:       'Voice-over & Voice Performance Fundamentals',
  desc:        'A complete programme for building a professional voice from scratch: from articulation, breath control and vocal range to a voice portfolio that is ready for the market. Available in person in Amman and live remote.',
  trainers: [
    { photo: instructorYasar, name: 'Yasar Abdo' },
    { photo: instructorRana,  name: 'Rana Al-Azzam' },
    { photo: instructorOmar,  name: 'Omar Al-Darabkeh' },
  ],
  trainerLine: 'Yasar Abdo · Rana Al-Azzam · Omar Al-Darabkeh',
  onsiteDuration: '16 hours (8 sessions)',
  liveDuration:   '12 hours (6 sessions)',
};

/* ── Grid card type ─────────────────────────────────────── */
interface GCard {
  slug:       string;
  title:      string;
  badge:      string;
  cover:      string;
  imgPos:     string;
  /** photo2: a second trainer shown beside the first (e.g. the advanced track). */
  instructor: { name: string; role: string; photo: string; photo2?: string };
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
    badge:    'حضوري في عمّان أو مباشر عن بُعد',
    cover:    coverAdvancedVoiceover,
    imgPos:   'center 32%',
    instructor: { name: 'أ. عمر الدرابكة · أ. يسار عبده', role: 'مدرّبا المسار المتقدّم', photo: instructorOmar, photo2: instructorYasar },
    price:    '250 د.أ · $350',
    priceJOD: 250,
    priceUSD: 350,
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
    priceJOD: 250,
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
    badge:    'مباشر عن بُعد',
    cover:    coverRana,
    imgPos:   'center 42%',
    instructor: { name: 'أ. رنا محمد العزام', role: 'إعلامية ومختصة تحرير لغوي', photo: instructorRana },
    price:    '$150',
    priceUSD: 150,
    duration: '12 ساعة / 6 جلسات',
    searchData: 'تمكين اللغة العربية التحرير اللغوي نحو صرف تدقيق رنا العزام',
    outcomes: [
      'كتابة عربية سليمة خالية من أخطاء النحو والإملاء.',
      'حقيبة مرجعية رقمية للقواعد النحوية والإملائية.',
      'شهادة رسمية معتمدة من تطبيق وجيز وأكاديمية كاسيت.',
    ],
    route: '/courses/arabic-language',
  },
];

/* English overlay for the curated cards, keyed by slug (photos, prices and routes are shared). */
type GCardEn = Pick<GCard, 'title' | 'badge' | 'price' | 'duration' | 'outcomes'> & { instructor: { name: string; role: string } };
const GRID_EN: Record<string, GCardEn> = {
  'voiceover-advanced': {
    title:    'Voice-over · Advanced Track',
    badge:    'In Amman or live remote',
    instructor: { name: 'Omar Al-Darabkeh · Yasar Abdo', role: 'Advanced track trainers' },
    price:    '250 JOD · $350',
    duration: '16 hrs / 8 sessions',
    outcomes: [
      'Tone colouring, character voices and dubbing.',
      'Confident documentary narration and commercial reads.',
      'A professionally produced, engineered demo reel for clients and agencies.',
    ],
  },
  presenter: {
    title:    'Intensive Course: Professional Presenter & Digital Media Skills',
    badge:    'In person in Amman',
    instructor: { name: 'Rana Mohammad Al-Azzam', role: 'Broadcaster, performance coach & language editor' },
    price:    '250 JOD',
    duration: '16 hrs / 8 sessions',
    outcomes: [
      'Produce a complete news report to international newsroom standards.',
      'A professional on-camera presentation, assessed by your trainer.',
      'An official certificate accredited by Kaseet Academy and Wajeez.',
    ],
  },
  'arabic-language': {
    title:    'Arabic Language Mastery & Language Editing',
    badge:    'Live remote',
    instructor: { name: 'Rana Mohammad Al-Azzam', role: 'Broadcaster & language editor' },
    price:    '$150',
    duration: '12 hrs / 6 sessions',
    outcomes: [
      'Clean Arabic writing, free of grammar and spelling mistakes.',
      'A digital reference kit of grammar and spelling rules.',
      'An official certificate accredited by Wajeez and Kaseet Academy.',
    ],
  },
};

/** Curated card in the visitor's language. */
function localCard(card: GCard, isEn: boolean): GCard {
  const en = isEn ? GRID_EN[card.slug] : undefined;
  if (!en) return card;
  return { ...card, ...en, instructor: { ...card.instructor, ...en.instructor } };
}

/* ── Grid card: a cinematic poster ──────────────────────── */
const ACCENTS = ['var(--k-teal)', 'var(--k-coral)', 'var(--k-honey)'];

function GridCard({ card, hidden, accent }: { card: GCard; hidden: boolean; accent: string }) {
  const { tr, isEn } = useLang();
  const href = card.route ?? waLink(card.title, isEn);
  const external = !card.route;
  const linkProps = external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  const ctaText = tr('تفاصيل الدورة والمواعيد', 'Course details & dates');
  const hit = card.route
    ? <Link href={card.route} className="kcp-hit" aria-label={`${card.title}: ${ctaText}`} />
    : <a href={href} {...linkProps} className="kcp-hit" aria-label={`${card.title}: ${ctaText}`} />;

  return (
    <article className="kcp" style={{ display: hidden ? 'none' : undefined, ['--a' as string]: accent }}>
      <div className="kcp-cover">
        {card.cover ? (
          <HomeImage src={card.cover} alt={card.title} loading="lazy" decoding="async"
            style={{ objectPosition: card.imgPos }} />
        ) : (
          <div className="kcp-ph" aria-hidden="true"><BookOpen size={42} color={GOLD} opacity={0.3} /></div>
        )}
      </div>
      <div className="kcp-shade" aria-hidden="true" />
      {hit}

      <div className="kcp-top">
        {card.badge && <span className="kcp-chip kcp-chip--dot">{card.badge}</span>}
      </div>

      <div className="kcp-body">
        {(card.instructor.photo || card.instructor.name) && (
          <div className="kcp-who">
            {card.instructor.photo && (
              <HomeImage src={card.instructor.photo} alt={card.instructor.name} loading="lazy" decoding="async" />
            )}
            {card.instructor.photo2 && (
              <HomeImage className="kcp-who2" src={card.instructor.photo2} alt="" loading="lazy" decoding="async" />
            )}
            <div>
              {card.instructor.name}
              {card.instructor.role && <small>{card.instructor.role}</small>}
            </div>
          </div>
        )}
        <h3>{card.title}</h3>

        {card.outcomes.length > 0 && (
          <div className="kcp-more"><div>
            <ul>
              {card.outcomes.map((o, i) => (
                <li key={i}><CheckCircle2 size={14} />{o}</li>
              ))}
            </ul>
          </div></div>
        )}

        <div className="kcp-foot">
          <div>
            <SwitchingPrice
              jod={card.priceJOD ?? null}
              usd={card.priceUSD ?? null}
              original={card.price}
              mainStyle={{ fontFamily: FP, fontWeight: 800, fontSize: 16, color: GOLD }}
              subStyle={{ color: 'rgba(255,255,255,0.7)' }}
            />
            {card.duration && (
              <span className="kcp-dur" style={{ display: 'flex' }}><Clock size={13} />{card.duration}</span>
            )}
          </div>
          <span className="kcp-go" aria-hidden="true"><Fwd size={20} /></span>
        </div>

        {card.route ? (
          <Link href={card.route} className="kcp-cta">{ctaText} <Fwd size={13} /></Link>
        ) : (
          <a href={href} {...linkProps} className="kcp-cta">{ctaText} <Fwd size={13} /></a>
        )}
      </div>
    </article>
  );
}

/* ── Main section export ─────────────────────────────────── */
export default function CoursesSection() {
  const { tr, isEn } = useLang();
  const FEAT = isEn ? { ...FEATURED, ...FEATURED_EN } : FEATURED;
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
    ...FEAT,
    slug:  liveFeatured.slug,
    // API titles/descriptions are Arabic; for the curated course English uses our own copy.
    title: isEn && featuredIsCurated ? FEAT.title : liveFeatured.nameAr,
    level: liveFeatured.level === 'advanced' ? tr('المستوى المتقدّم', 'Advanced level') : tr('مبتدئ إلى متوسط', 'Beginner to intermediate'),
    desc:  isEn && featuredIsCurated ? FEAT.desc : liveFeatured.shortDescription ?? (featuredIsCurated ? FEAT.desc : ''),
    type:  modeBadge(liveFeatured, true, isEn) || (featuredIsCurated ? FEAT.type : ''),
    cover: featuredIsCurated && (!liveFeatured.imageUrl || liveFeatured.imageUrl === '/course-covers/voiceover.jpg')
      ? FEATURED.cover
      : liveFeatured.imageUrl ?? '',
    imgPos: featuredIsCurated ? FEATURED.imgPos : 'center',
    trainers: featuredIsCurated ? FEAT.trainers : [],
    trainerLine: featuredIsCurated ? FEAT.trainerLine : '',
    onsiteEnabled:  liveFeatured.onsiteEnabled,
    liveEnabled:    liveFeatured.liveEnabled,
    onsitePrice:    liveFeatured.onsitePriceJOD,
    livePrice:      liveFeatured.livePriceUSD,
    onsiteDuration: durationLine({ ...liveFeatured, onsiteEnabled: true, liveEnabled: false }, isEn) || (featuredIsCurated ? FEAT.onsiteDuration : ''),
    liveDuration:   durationLine({ ...liveFeatured, onsiteEnabled: false, liveEnabled: true }, isEn) || (featuredIsCurated ? FEAT.liveDuration : ''),
  } : { ...FEAT, onsiteEnabled: true, liveEnabled: true, onsitePrice: 216, livePrice: 150 };

  // Grid: all active, non-excluded courses (the hero's course included, same
  // as the original static design), ordered by admin-set display order.
  // Deliberately NOT excluding the featured slug — doing so caused a grid
  // card to disappear the instant the live fetch resolved (layout shift).
  const gridSlugs = liveCourses.length
    ? eligible.filter(c => c.slug !== 'voiceover').slice().sort((a, b) => a.displayOrder - b.displayOrder).map(c => c.slug)
    : GRID.filter(c => !EXCLUDED_FROM_GRID.has(c.slug)).map(c => c.slug);
  const grid: GCard[] = gridSlugs.map(slug => {
    const raw = GRID.find(c => c.slug === slug);
    const base = raw ? localCard(raw, isEn) : undefined;
    const live = liveBySlug.get(slug);
    if (!live) return base ?? null;
    return {
      ...(base ?? {
        slug, imgPos: 'center', instructor: { name: '', role: '', photo: '' },
        searchData: live.nameAr, outcomes: [],
      }),
      // API titles stay as they are, except curated cards in English.
      title:    isEn && base ? base.title : live.nameAr,
      // Curated cards can supply a specific campaign image. Keep that artwork
      // ahead of a generic image left on the course record.
      cover:    base?.cover ?? live.imageUrl ?? '',
      badge:    modeBadge(live, false, isEn) || base?.badge || '',
      price:    priceLine(live, isEn) || base?.price || '',
      priceJOD: live.onsiteEnabled ? live.onsitePriceJOD : null,
      priceUSD: live.liveEnabled ? live.livePriceUSD : null,
      duration: durationLine(live, isEn) || base?.duration || '',
      route:    `/courses/${live.slug}`,
    };
  }).filter((c): c is GCard => c !== null);

  return (
    <section id="courses" className="sec sec--courses section-block relative overflow-hidden">
      {/* subtle top glow */}
      <div className="absolute pointer-events-none" style={{
        top: -60, left: '50%', transform: 'translateX(-50%)',
        width: '70%', height: 200,
        background: 'radial-gradient(ellipse at top, color-mix(in srgb, var(--k-teal) 9%, transparent) 0%, transparent 70%)',
      }} />

      {/* ── inner container ── */}
      <div className="relative z-10 mx-auto" style={{
        maxWidth: 1120,
        padding: '0 clamp(16px,4vw,40px)',
      }}>

        {/* ── Header ── */}
        <header style={{ textAlign: 'start', marginBottom: 30 }}>
          <div className="k-eyebrow" style={{ marginBottom: 12 }}>{tr('ابدأ رحلتك من هنا', 'Start your journey here')}</div>
          <h2 style={{
            fontFamily: F, fontWeight: 900,
            fontSize: 'clamp(28px,4.6vw,50px)',
            color: OFF, lineHeight: 1.25, margin: 0,
          }}>
            {tr(<>دوراتنا <span className="k-grad-text">المتميّزة</span></>, <>Our <span className="k-grad-text">featured</span> courses</>)}
          </h2>
          <p style={{
            fontFamily: F, fontWeight: 500,
            fontSize: 'clamp(14px,1.8vw,18px)',
            color: 'rgb(var(--k-fg) / 0.72)',
            marginTop: 14, maxWidth: 660, marginInlineStart: 0, lineHeight: 1.8,
          }}>
            {tr('في عمّان أو مباشرةً عن بُعد، بمجموعات صغيرة تضمن لك وقتاً حقيقياً أمام الميكروفون.', 'In Amman or live remote, in small groups that give you real time at the microphone.')}
          </p>

        </header>

        {/* ── Featured course: the wide poster ── */}
        <article className="kcp kcp--wide course-featured" style={{ ['--a' as string]: 'var(--k-teal)' }}>
          <span className="k-ring" aria-hidden="true" />
          <div className="kcp-cover">
            {featured.cover ? (
              <HomeImage src={featured.cover} alt={featured.title} loading="lazy" decoding="async"
                {...(featured.cover === FEATURED.cover ? { srcSet: '/img/courses/voiceover-featured-1100.webp 1100w, /img/courses/voiceover-featured-1800.webp 1800w', sizes: '(max-width: 767px) 100vw, 1100px' } : {})}
                style={{ objectPosition: featured.imgPos ?? 'center top' }} />
            ) : (
              <div className="kcp-ph" aria-hidden="true"><BookOpen size={64} color={GOLD} opacity={0.28} /></div>
            )}
          </div>
          <div className="kcp-shade" aria-hidden="true" />

          <div className="kcp-top">
            <span className="kcp-chip kcp-chip--gold">
              <Star size={11} fill={NAVY} color={NAVY} /> {tr('الأكثر طلباً', 'Most popular')}
            </span>
          </div>

          <div className="kcp-body">
            {featured.type && (
              <span className="kcp-chip kcp-chip--dot" style={{ alignSelf: 'flex-start' }}>{featured.type}</span>
            )}
            <span className="kcp-level">{featured.level}</span>
            <h3>{featured.title}</h3>
            <p className="kcp-desc">{featured.desc}</p>

            {featured.trainers.length > 0 && (
              <div className="kcp-team">
                <div className="faces">
                  {featured.trainers.map((t, i) => (
                    <HomeImage key={i} src={t.photo} alt={t.name} loading="lazy" decoding="async" />
                  ))}
                </div>
                <div>
                  <b>{tr('بإشراف نخبة من أفضل المدربين', 'Led by a hand-picked team of top trainers')}</b>
                  <span>{featured.trainerLine}</span>
                </div>
              </div>
            )}

            <div className="kcp-foot">
              <div className="kcp-modes">
                {featured.onsiteEnabled && featured.onsitePrice != null && (
                  <div className="kcp-mode" style={{ ['--m' as string]: 'var(--k-honey)' }}>
                    <span><MapPin size={14} />{tr('حضوري', 'In person')}</span>
                    {featured.onsiteDuration && <small>{featured.onsiteDuration}</small>}
                    <SwitchingPrice
                      jod={featured.onsitePrice}
                      original={<>{featured.onsitePrice} <small style={{ fontSize: 11, fontFamily: F }}>{tr('د.أ', 'JOD')}</small></>}
                      mainStyle={{ fontFamily: FP, fontWeight: 800, fontSize: 15, color: GOLD }}
                      subStyle={{ color: 'rgba(255,255,255,0.7)' }}
                    />
                  </div>
                )}
                {featured.liveEnabled && featured.livePrice != null && (
                  <div className="kcp-mode" style={{ ['--m' as string]: 'var(--k-teal)' }}>
                    <span><Wifi size={14} />{tr('مباشر عن بُعد', 'Live remote')}</span>
                    {featured.liveDuration && <small>{featured.liveDuration}</small>}
                    <SwitchingPrice
                      usd={featured.livePrice}
                      original={<>{featured.livePrice} <small style={{ fontSize: 11, fontFamily: F }}>$</small></>}
                      mainStyle={{ fontFamily: FP, fontWeight: 800, fontSize: 15, color: GOLD }}
                      subStyle={{ color: 'rgba(255,255,255,0.7)' }}
                    />
                  </div>
                )}
              </div>
              <Link href={`/courses/${featured.slug}`} className="kcp-wide-cta">
                {tr('تفاصيل الدورة والمواعيد', 'Course details & dates')} <Fwd size={14} />
              </Link>
            </div>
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
              accent={ACCENTS[i % ACCENTS.length]}
            />
          ))}

        </div>

        {/* ── Private training: any course, one to one, on the student's time ── */}
        <Link href="/private-training" className="kcp-private">
          <img className="kcp-private-img" src="/img/courses/private-training-700.webp"
            srcSet="/img/courses/private-training-700.webp 700w, /img/courses/private-training-1125.webp 1125w"
            sizes="(max-width: 767px) 100vw, 560px" alt="" loading="lazy" decoding="async" />
          <div className="kcp-private-txt">
            <span className="kcp-private-eye">{tr('تدريب خاص · واحد لواحد', 'Private training · one to one')}</span>
            <h3>{tr(<>مدرّبٌ لك وحدك…<br /><em>وعلى وقتك.</em></>, <>A trainer just for you…<br /><em>on your time.</em></>)}</h3>
            <p>{tr('أيّ دورة من دوراتنا، مع المدرّب الذي تختاره، وفي المواعيد التي تناسبك.', 'Any of our courses, with the trainer you choose, at the times that suit you.')}</p>
            <p className="kcp-private-price">
              <span>{tr('حضوري في عمّان', 'In person in Amman')}</span>
              <span><i className="kcp-live" aria-hidden="true" />{tr('مباشر عن بُعد', 'Live remote')}</span>
            </p>
            <span className="kcp-private-go">{tr('اكتشف التدريب الخاص', 'Explore private training')}{isEn ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}</span>
          </div>
        </Link>

        {/* ── Not sure which course? → free advice on WhatsApp (there is no all-courses page) ── */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 36 }}>
          <a
            href={`https://wa.me/962771052222?text=${encodeURIComponent(tr('مرحباً، أحتاج مساعدة في اختيار الدورة المناسبة لي', 'Hello, I need help choosing the right course for me'))}`}
            target="_blank" rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              fontFamily: F, fontWeight: 600, fontSize: 15.5,
              height: 50, padding: '0 32px', borderRadius: 14,
              color: 'rgb(var(--k-fg) / 0.62)',
              background: 'transparent',
              border: '1px solid rgb(var(--k-w) / 0.16)',
              textDecoration: 'none',
              transition: 'color .22s, border-color .22s, background .22s',
            }}
            onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
              color: GOLD_T, borderColor: 'rgba(255,193,7,0.40)', background: 'rgb(var(--k-w) / 0.04)',
            })}
            onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
              color: 'rgb(var(--k-fg) / 0.62)', borderColor: 'rgb(var(--k-w) / 0.16)', background: 'transparent',
            })}
          >
            {tr('محتار أي دورة تناسبك؟ استشر ياقوت مجاناً', 'Not sure which course suits you? Ask Yaqoot for free')}
          </a>
        </div>
      </div>

      {/* scoped responsive + placeholder colour */}
      <style>{`
        .sec--courses {
          --cs-card: var(--k-card); --cs-ph: #26303f; --cs-fade: 49 61 84;
          --cs-overlay: linear-gradient(180deg, rgba(22,30,46,0.97) 0%, rgba(14,20,34,0.99) 100%);
        }
        html[data-theme='light'] .sec--courses {
          --cs-card: #FFFFFF; --cs-ph: #EFE9DC; --cs-fade: 255 255 255;
          --cs-overlay: linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(246,242,233,0.99) 100%);
        }
        @media (max-width: 900px) {
          .courses-grid-4  { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
          /* An odd last card sits centred under the pair instead of alone on one side. */
          .courses-grid-4 > :last-child:nth-child(odd) { grid-column: 1 / -1; justify-self: center; width: calc(50% - 9px); }
        }
        @media (max-width: 560px) {
          .courses-grid-4 { grid-template-columns: 1fr !important; }
          .courses-grid-4 > :last-child:nth-child(odd) { width: auto; justify-self: stretch; }
        }
        input[placeholder]::placeholder { color: rgb(var(--k-w) / 0.45); }
      `}</style>
    </section>
  );
}
