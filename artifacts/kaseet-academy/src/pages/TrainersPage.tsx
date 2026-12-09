/**
 * ⑫ TrainersPage — صفحة قائمة المدرّبين
 */
import { Link } from 'wouter';
import Navbar from '../components/Navbar';
import SiteFooter from '../components/SiteFooter';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import { usePageMeta } from '../hooks/usePageMeta';
import { TRAINERS } from '../data/trainers';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

// صور المدرّبين (import مباشر)
import yasar from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import rana  from '@assets/optimized/auto/trainer-rana-azzam_1785428982698.webp';
import omar  from '@assets/trainer-omar_1785428945248.jpg';

const PHOTOS: Record<string, string> = {
  'yasar-abdo':           yasar,
  'rana-azzam':           rana,
  'omar-darabkeh':        omar,
  // 'dr-soheib-khawaldeh' ← لا صورة — avatar احتياطي
};

const GOLD   = '#FFC107';
const CREAM  = '#F5F4F0';
const INK    = '#18202F';
const INK2   = '#56617A';
const F      = 'var(--font-ar)';
const FP     = "'Poppins', sans-serif";

const COURSE_LABELS: Record<string, { ar: string; en: string }> = {
  'voiceover':         { ar: 'أساسيات التعليق',            en: 'Voice-over Fundamentals' },
  'voiceover-live':    { ar: 'أساسيات التعليق (أونلاين)',  en: 'Voice-over Fundamentals (live online)' },
  'presenter':         { ar: 'المذيع المحترف',             en: 'The Professional Presenter' },
  'arabic-language':   { ar: 'اللغة العربية للمذيعين',     en: 'Arabic Language for Presenters' },
  'public-speaking':   { ar: 'فن الخطابة',                 en: 'Public Speaking' },
};

export default function TrainersPage() {
  const { tr, isEn, lang, dir } = useLang();
  const { isLight } = useTheme();
  usePageMeta({
    title:       { ar: 'فريق المدرّبين | كاسيت أكاديمي', en: 'Our trainers | Kaseet Academy' },
    description: {
      ar: 'تعرّف على مدرّبي كاسيت أكاديمي — خبراء الأداء الصوتي والإعلام وفن الخطابة.',
      en: 'Meet the Kaseet Academy trainers — experts in voice performance, media and public speaking.',
    },
  });


  return (
    <>
      <Navbar />
      <div style={{ background: CREAM, minHeight: '100vh', paddingTop: 80 }}>

        {/* Hero */}
        <section style={{
          background: isLight ? 'var(--k-deep)' : '#0D0B14',
          padding: 'clamp(48px,8vw,96px) clamp(16px,4vw,48px)',
          textAlign: 'center',
        }}>
          <div style={{ maxWidth: 1100, margin: '0 auto 20px' }} dir={dir}>
            <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('المدرّبون', 'Trainers') }]} theme={isLight ? 'light' : 'dark'} />
          </div>
          <p style={{
            fontFamily: FP, fontSize: 12, fontWeight: 600, letterSpacing: '0.12em',
            color: 'var(--k-gold-text)', textTransform: 'uppercase', marginBottom: 12,
          }}>Our Trainers</p>
          <h1 style={{
            fontFamily: F, fontSize: 'clamp(28px,5vw,48px)', fontWeight: 900,
            color: 'var(--k-strong)', margin: 0,
          }}>{tr('فريق المدرّبين', 'Meet our trainers')}</h1>
          <p style={{
            fontFamily: F, fontSize: 'clamp(15px,1.8vw,18px)', color: 'rgb(var(--k-w) / 0.65)',
            marginTop: 12, maxWidth: 600, marginInline: 'auto',
          }}>
            {tr('محترفون يجمعون بين الممارسة الميدانية والأسلوب التعليمي المتقن', 'Working professionals who pair real industry practice with polished teaching')}
          </p>
        </section>

        {/* Cards */}
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          padding: 'clamp(40px,6vw,72px) clamp(16px,4vw,48px)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px,100%),1fr))',
          gap: 28,
        }}>
          {TRAINERS.map((trainer) => {
            const photo = PHOTOS[trainer.slug];
            const name  = isEn ? trainer.nameEn : trainer.name;
            const bio   = isEn ? trainer.bioEn : trainer.bio;
            const cut   = isEn ? 140 : 110;
            return (
              <Link key={trainer.slug} href={`/trainers/${trainer.slug}`} style={{ textDecoration: 'none' }}>
                <div
                  style={{
                    background: '#fff', borderRadius: 20,
                    boxShadow: '0 2px 20px rgba(0,0,0,0.07)',
                    border: '1px solid rgba(24,32,47,0.07)',
                    overflow: 'hidden', cursor: 'pointer',
                    transition: 'transform .2s, box-shadow .2s',
                  }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    transform: 'translateY(-4px)', boxShadow: '0 8px 36px rgba(0,0,0,0.14)',
                  })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                    transform: 'none', boxShadow: '0 2px 20px rgba(0,0,0,0.07)',
                  })}
                >
                  {/* Avatar */}
                  <div style={{ position: 'relative', height: 220, overflow: 'hidden' }}>
                    {photo ? (
                      <img
                        src={photo}
                        alt={tr(`صورة المدرّب/ة ${trainer.name}`, `Photo of ${trainer.nameEn}`)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 20%' }}
                      />
                    ) : (
                      <div style={{
                        width: '100%', height: '100%',
                        background: `linear-gradient(135deg, ${trainer.avatarColor}cc, ${trainer.avatarColor}55)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <span style={{
                          fontFamily: F, fontWeight: 900, fontSize: 64,
                          color: '#fff',
                        }}>
                          {(isEn ? name.replace(/^Dr.s*/, '') : name).split(' ').map(w => w.charAt(0)).join('').substring(0, 2)}
                        </span>
                      </div>
                    )}
                    {/* Gradient overlay */}
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      height: 80,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.40), transparent)',
                    }} />
                  </div>

                  {/* Content */}
                  <div style={{ padding: '18px 20px 22px' }}>
                    <h2 style={{
                      fontFamily: F, fontWeight: 800, fontSize: 20,
                      color: INK, margin: '0 0 4px',
                    }}>{name}</h2>
                    <p style={{
                      fontFamily: F, fontSize: 13, color: '#8A6200',
                      fontWeight: 700, margin: '0 0 12px',
                    }}>{isEn ? trainer.titleEn : trainer.title}</p>
                    <p style={{
                      fontFamily: F, fontSize: 14, color: INK2,
                      lineHeight: 1.75, margin: '0 0 14px',
                    }}>
                      {bio.substring(0, cut)}{bio.length > cut ? '…' : ''}
                    </p>

                    {/* Course tags */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {trainer.courses.filter(c => c !== 'public-speaking' && c !== 'masar-khataba').map((c) => (
                        <span key={c} style={{
                          background: `${GOLD}18`, border: `1px solid ${GOLD}44`,
                          color: '#8A6200', fontFamily: F, fontSize: 12, fontWeight: 700,
                          padding: '3px 10px', borderRadius: 999,
                        }}>
                          {COURSE_LABELS[c]?.[lang] ?? c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
