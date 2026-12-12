// ── Academic Tracks Section — Masterclass terminology ────────
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import SectionHeader, { Gold } from './SectionHeader';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

import HomeImage from './HomeImage';
import mediaTrackImg     from '@assets/optimized/auto/media-track_1785431174381.webp';
import voiceoverTrackImg from '@assets/optimized/auto/voiceover-track_1785431174382.webp';
import publicSpeakingImg from '@assets/optimized/auto/engage-your-audience-2_1787084523466.webp';

interface Track {
  id:              number;
  title:           string;
  desc:            string;
  hours:           string;
  image:           string;
  imgPos:          string;
  route?:          string;
  inPersonOld:     string;   // مشطوب
  inPersonNew:     string;   // بارز ذهبي
  inPersonSessions:string;   // ساعات / لقاءات
  onlineOld:       string;
  onlineNew:       string;
}

const TRACKS: Track[] = [
  {
    id: 1,
    title:            'ماستركلاس التعليق والأداء الصوتي',
    desc:             'رحلة متكاملة لتطوير نبرات الصوت، التنفس الصحيح، وتدريب الأداء الصوتي لمختلف الإعلانات، الوثائقيات والبودكاست.',
    hours:            '44 ساعة · 12 محطة · 13 مخرجاً',
    image:            voiceoverTrackImg,
    imgPos:           'center 30%',
    route:            '/masterclass-voice',
    inPersonOld:      '260 د.أ',
    inPersonNew:      '218 د.أ',
    inPersonSessions: '16 ساعة · 8 لقاءات',
    onlineOld:        '200 $',
    onlineNew:        '150 $',
  },
  {
    id: 2,
    title:            'ماستركلاس الإعلام',
    desc:             'برنامج شامل للتدريب على التقديم التلفزيوني والإذاعي، إعداد البرامج، وإتقان الحضور أمام الكاميرا بثقة واحتراف.',
    hours:            '40 ساعة · 10 محطات · 8 مشاريع',
    image:            mediaTrackImg,
    imgPos:           'center 45%',
    route:            '/masterclass-elam',
    inPersonOld:      '260 د.أ',
    inPersonNew:      '218 د.أ',
    inPersonSessions: '16 ساعة · 8 لقاءات',
    onlineOld:        '200 $',
    onlineNew:        '150 $',
  },
  {
    id: 3,
    title:            'ماستركلاس فن الخطابة والتواصل القيادي',
    desc:             'برنامج تطبيقي لبناء الكاريزما والقيادة الصوتية، إتقان لغة الجسد والتأثير في الجمهور والتخلص من رهبة المسرح.',
    hours:            '42 ساعة · 12 محطة · 13 مخرجاً',
    image:            publicSpeakingImg,
    imgPos:           'center center',
    route:            '/masterclass-khataba',
    inPersonOld:      '260 د.أ',
    inPersonNew:      '218 د.أ',
    inPersonSessions: '16 ساعة · 8 لقاءات',
    onlineOld:        '200 $',
    onlineNew:        '150 $',
  },
];

/* English copy, keyed by id (images and routes are shared) */
const TRACKS_EN: Record<number, Pick<Track, 'title' | 'desc' | 'hours' | 'inPersonOld' | 'inPersonNew' | 'inPersonSessions'>> = {
  1: {
    title: 'Voice-over & Voice Performance Masterclass',
    desc:  'A complete journey to develop your vocal tone and breathing, and to train your voice performance for commercials, documentaries and podcasts.',
    hours: '44 hours · 12 stages · 13 deliverables',
    inPersonOld: '260 JOD', inPersonNew: '218 JOD', inPersonSessions: '16 hours · 8 sessions',
  },
  2: {
    title: 'Media Masterclass',
    desc:  'A comprehensive programme in TV and radio presenting, show preparation and a confident, professional presence on camera.',
    hours: '40 hours · 10 stages · 8 projects',
    inPersonOld: '260 JOD', inPersonNew: '218 JOD', inPersonSessions: '16 hours · 8 sessions',
  },
  3: {
    title: 'Public Speaking & Leadership Communication Masterclass',
    desc:  'A hands-on programme to build charisma and vocal leadership, master body language, move your audience and overcome stage fright.',
    hours: '42 hours · 12 stages · 13 deliverables',
    inPersonOld: '260 JOD', inPersonNew: '218 JOD', inPersonSessions: '16 hours · 8 sessions',
  },
};

function TrackCard({ track: trackAr }: { track: Track }) {
  const [hov, setHov] = useState(false);
  const { tr, isEn } = useLang();
  const { isLight } = useTheme();
  const track: Track = isEn ? { ...trackAr, ...TRACKS_EN[trackAr.id] } : trackAr;
  const Fwd = isEn ? ArrowRight : ArrowLeft;

  const cardStyle: React.CSSProperties = {
    borderRadius:         'var(--k-radius)',
    overflow:             'hidden',
    background:           hov ? 'var(--k-card-hi)' : 'var(--k-card)',
    ['--spot' as string]: 'var(--k-coral)',
    backdropFilter:       'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    // Keep the border transparent in both states. Changing border color on
    // hover caused a bright flickering outline while the pointer crossed cards.
    border:     '1px solid var(--k-card-line)',
    boxShadow:  isLight
      ? (hov ? '0 20px 45px rgb(var(--k-shadow) / 0.16)' : '0 10px 30px rgb(var(--k-shadow) / 0.08)')
      : (hov ? '0 24px 54px rgba(0,0,0,0.45), 0 0 50px -18px color-mix(in srgb, var(--k-coral) 55%, transparent)' : '0 10px 30px rgba(0,0,0,0.25)'),
    transform:  hov ? 'translateY(-6px)' : 'translateY(0)',
    transition: 'transform 0.28s ease, background 0.28s ease, box-shadow 0.28s ease',
    display:    'flex',
    flexDirection: 'column',
    height:     '100%',
    textDecoration: 'none',
    color: 'inherit',
    cursor: track.route ? 'pointer' : 'default',
  };

  const inner = (
    <>
      {/* Cover image */}
      <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden', flexShrink: 0 }}>
        <HomeImage
          src={track.image}
          alt={track.title}
          style={{
            width: '100%', height: '100%',
            objectFit: 'cover', objectPosition: track.imgPos,
            display: 'block',
            transform: hov ? 'scale(1.05)' : 'scale(1.0)',
            transition: 'transform 0.55s ease',
          }}
        />
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 60,
          background: isLight
            ? 'linear-gradient(to bottom, transparent, rgba(27,43,75,0.35))'
            : 'linear-gradient(to bottom, transparent, rgba(18,28,46,0.88))',
          pointerEvents: 'none',
        }} />
        {hov && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--k-coral) 12%, transparent) 0%, transparent 55%)',
            pointerEvents: 'none',
          }} />
        )}
      </div>

      {/* Card body */}
      <div style={{
        padding: 'clamp(18px,2.2vw,26px)',
        display: 'flex', flexDirection: 'column', gap: 12,
        textAlign: 'start', flex: 1,
      }}>
        {/* Title */}
        <h3 style={{
          fontFamily: 'var(--font-ar)', fontWeight: 600,
          fontSize: 20,
          color: hov ? 'var(--k-strong)' : 'rgb(var(--k-fg) / 0.96)',
          lineHeight: 1.3, margin: 0,
          letterSpacing: '0.01em',
          transition: 'color 0.25s',
        }}>
          {track.title}
        </h3>

        {/* Hours strip */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '4px 10px', borderRadius: 999,
          background: 'color-mix(in srgb, var(--k-coral) 12%, transparent)',
          border: '1px solid color-mix(in srgb, var(--k-coral) 32%, transparent)',
          alignSelf: 'flex-start',
        }}>
          <span style={{
            fontFamily: 'Poppins, sans-serif', fontSize: 11, fontWeight: 600,
            color: 'var(--k-coral-t)', letterSpacing: '0.02em',
          }}>
            {track.hours}
          </span>
        </div>

        {/* Gold accent */}
        <div style={{
          height: 2, borderRadius: 2,
          background: hov ? 'var(--k-grad)' : 'color-mix(in srgb, var(--k-coral) 45%, transparent)',
          width: hov ? 56 : 36,
          transition: 'background 0.3s, width 0.3s',
          alignSelf: 'flex-start',
        }} />

        {/* Description */}
        <p style={{
          fontFamily: 'var(--font-ar)', fontWeight: 400,
          fontSize: 15,
          color: 'rgb(var(--k-fg) / 0.58)',
          lineHeight: 1.9, margin: 0,
          flexGrow: 1, textAlign: 'start',
          display: '-webkit-box' as const,
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical' as const,
          overflow: 'hidden',
        }}>
          {track.desc}
        </p>

        {/* CTA */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'flex-start',
          gap: 6, paddingTop: 8,
          borderTop: '1px solid rgba(255,193,7,0.12)', marginTop: 'auto',
        }}>
          <span style={{
            fontFamily: 'var(--font-ar)', fontWeight: 600, fontSize: 14,
            color: hov ? 'var(--k-gold-text)' : 'rgb(var(--k-fg) / 0.42)',
            transition: 'color 0.25s', cursor: 'pointer',
          }}>
            {tr('اكتشف الماستركلاس', 'Explore the Masterclass')}
          </span>
          <Fwd
            size={14}
            color="currentColor"
            style={{
              color: hov ? 'var(--k-gold-text)' : 'rgb(var(--k-fg) / 0.30)',
              transition: 'color 0.25s, transform 0.25s',
              transform: hov ? `translateX(${isEn ? 3 : -3}px)` : 'translateX(0)',
            }}
          />
        </div>
      </div>
    </>
  );

  if (track.route) {
    return (
      <Link
        href={track.route}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={cardStyle}
        className="k-spot"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={cardStyle}
      className="k-spot"
    >
      {inner}
    </div>
  );
}

export default function TracksSection() {
  const { tr } = useLang();
  return (
    <section id="masterclasses" className="sec sec--tracks section-block relative overflow-hidden">
      {/* ── Windscreen foam geometry (left) ── */}
      <div className="geo" aria-hidden="true">
        <svg viewBox="0 0 260 280" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{position:'absolute',left:0,top:'50%',transform:'translateY(-50%)',width:'13%',minWidth:70,height:'auto'}}>
          {[0,1,2,3,4,5].flatMap(row =>
            [0,1,2,3,4].map(col => (
              <circle key={`${row}-${col}`}
                cx={col * 48 + (row % 2) * 24 + 10}
                cy={row * 44 + 10}
                r={6}
                fill={`rgba(30,122,133,${0.12 + ((row + col) % 3) * 0.05})`}
              />
            ))
          )}
          <circle cx="220" cy="40"  r="5" fill="rgba(255,193,7,.09)"/>
          <circle cx="240" cy="80"  r="4" fill="rgba(255,193,7,.07)"/>
          <circle cx="215" cy="120" r="5" fill="rgba(255,193,7,.09)"/>
          <circle cx="238" cy="160" r="4" fill="rgba(255,193,7,.07)"/>
        </svg>
      </div>

      <div className="absolute pointer-events-none" style={{
        top: -80, left: '50%', transform: 'translateX(-50%)',
        width: '80%', height: 200,
        background: 'radial-gradient(ellipse at top, color-mix(in srgb, var(--k-coral) 8%, transparent) 0%, transparent 70%)',
      }} />

      <div className="relative z-10 mx-auto px-4" style={{ maxWidth: 1160 }}>

        {/* Section header */}
        <SectionHeader
          badge={tr('ماستركلاسات كاسيت', 'Kaseet Masterclasses')}
          heading={tr(<>حين تريد أن <Gold>تتجاوز الأساسيات</Gold></>, <>When you want to <Gold>go beyond the basics</Gold></>)}
          description={tr('مسارات من 40 ساعة وأكثر، تخرج منها بمشاريع حقيقية تُسمِعها لأي عميل.', 'Tracks of 40+ hours that leave you with real projects you can play to any client.')}
          style={{ marginBottom: 48 }}
        />

        {/* 3-column grid */}
        <div className="tracks-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gridAutoRows: '1fr',
          gap: 24,
        }}>
          {TRACKS.filter(track => track.route !== '/masterclass-khataba').map(track => <TrackCard key={track.id} track={track} />)}
        </div>

      </div>

      <style>{`
        @media (max-width: 767px) {
          .tracks-grid { grid-template-columns: 1fr !important; }
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .tracks-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>
    </section>
  );
}
