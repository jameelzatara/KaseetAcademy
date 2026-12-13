/**
 * ⑫ TrainerDetailPage — صفحة المدرّب الفردية
 */
import { useEffect } from 'react';
import { Link, useParams } from 'wouter';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import SiteFooter from '../components/SiteFooter';
import { usePageMeta } from '../hooks/usePageMeta';
import { getTrainer } from '../data/trainers';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

// صور المدرّبين
import yasar from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import rana  from '@assets/optimized/auto/trainer-rana-azzam_1785428982698.webp';
import omar  from '@assets/trainer-omar_1785428945248.jpg';

const PHOTOS: Record<string, string> = {
  'yasar-abdo':    yasar,
  'rana-azzam':    rana,
  'omar-darabkeh': omar,
};

const honeyMix  = (p: number) => `color-mix(in srgb, var(--k-honey) ${p}%, transparent)`;
// Theme tokens, so the page matches the rest of the (dark-first) site.
const INK   = 'var(--k-strong)';
const INK2  = 'rgb(var(--k-fg) / 0.72)';
const HONEY_INK = 'var(--tr-honey-ink)'; // set per theme on the page wrapper
const F     = 'var(--font-ar)';
const FP    = "'Poppins', sans-serif";

const COURSE_LABELS: Record<string, { ar: string; en: string }> = {
  'voiceover':         { ar: 'أساسيات التعليق والأداء الصوتي', en: 'Voice-over & Voice Performance Fundamentals' },
  'voiceover-live':    { ar: 'أساسيات التعليق — مباشر عن بُعد',  en: 'Voice-over Fundamentals — Live remote' },
  'presenter':         { ar: 'المذيع المحترف',                 en: 'The Professional Presenter' },
  'arabic-language':   { ar: 'إتقان اللغة العربية وفنون النطق', en: 'Arabic Mastery & Pronunciation' },
  'public-speaking':   { ar: 'فن الخطابة والتأثير',            en: 'Public Speaking & Influence' },
};

const COURSE_PATHS: Record<string, string> = {
  'voiceover':         '/courses/voiceover',
  'voiceover-live':    '/courses/voiceover?mode=live',
  'presenter':         '/courses/presenter',
  'arabic-language':   '/courses/arabic-language',
  'public-speaking':   '/courses/public-speaking',
};

export default function TrainerDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const trainer = getTrainer(slug ?? '');
  const { tr, isEn, lang, dir } = useLang();
  const { isLight } = useTheme();

  usePageMeta({
    title: trainer
      ? { ar: `${trainer.name} — مدرّب كاسيت أكاديمي`, en: `${trainer.nameEn} — Kaseet Academy trainer` }
      : { ar: 'مدرّب غير موجود', en: 'Trainer not found' },
    description: trainer ? { ar: trainer.bio, en: trainer.bioEn } : '',
  });


  // Course JSON-LD for each course the trainer teaches
  useEffect(() => {
    if (!trainer) return;
    const existing = document.getElementById('trainer-jsonld');
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.id   = 'trainer-jsonld';
    script.type = 'application/ld+json';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type':    'Person',
      name:       isEn ? trainer.nameEn : trainer.name,
      alternateName: isEn ? trainer.name : trainer.nameEn,
      jobTitle:   isEn ? trainer.titleEn : trainer.title,
      description: isEn ? trainer.bioEn : trainer.bio,
      worksFor: {
        '@type': 'EducationalOrganization',
        name:    isEn ? 'Kaseet Academy' : 'كاسيت أكاديمي',
        url:     'https://kaseet.com',
      },
      knowsAbout: isEn ? trainer.specialtiesEn : trainer.specialties,
    });
    document.head.appendChild(script);
    return () => { document.getElementById('trainer-jsonld')?.remove(); };
  }, [trainer, isEn]);

  if (!trainer) {
    return (
      <>
        <div style={{ background: 'var(--k-bg)', minHeight: '100vh', paddingTop: 120, textAlign: 'center', ['--tr-honey-ink' as string]: isLight ? '#9A6410' : 'var(--k-honey)' }}>
          <p style={{ fontFamily: F, fontSize: 22, color: INK }}>{tr('لم يُعثر على المدرّب.', 'Trainer not found.')}</p>
          <Link href="/trainers" style={{ color: HONEY_INK, fontFamily: F, fontWeight: 700 }}>
            ← {tr('عودة إلى فريق المدرّبين', 'Back to our trainers')}
          </Link>
        </div>
        <SiteFooter />
      </>
    );
  }

  const photo = PHOTOS[trainer.slug];
  const name  = isEn ? trainer.nameEn : trainer.name;

  return (
    <>
      <div style={{ background: 'var(--k-bg)', minHeight: '100vh', paddingTop: 80, ['--tr-honey-ink' as string]: isLight ? '#9A6410' : 'var(--k-honey)' }}>

        {/* Hero */}
        <section style={{
          background: 'var(--k-deep)',
          padding: 'clamp(48px,7vw,80px) clamp(16px,4vw,48px)',
        }}>
          <div style={{ maxWidth: 860, margin: '0 auto 20px' }} dir={dir}>
            <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('المدرّبون', 'Trainers'), href: '/trainers' }, { label: name }]} theme={isLight ? 'light' : 'dark'} />
          </div>
          <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', gap: 36, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Avatar */}
            <div style={{
              width: 'clamp(100px,20vw,160px)', height: 'clamp(100px,20vw,160px)',
              borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
              border: `3px solid ${honeyMix(45)}`,
            }}>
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
                  <span style={{ fontFamily: F, fontWeight: 900, fontSize: 56, color: '#fff' }}>
                    {(isEn ? name.replace(/^Dr.s*/, '') : name).split(' ').map(w => w.charAt(0)).join('').substring(0, 2)}
                  </span>
                </div>
              )}
            </div>

            {/* Info */}
            <div style={{ flex: 1 }}>
              <p className="k-eyebrow" style={{ margin: '0 0 8px' }}>
                Kaseet Trainer
              </p>
              <h1 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(26px,4vw,42px)', color: 'var(--k-strong)', margin: '0 0 6px' }}>
                {name}
              </h1>
              <p style={{ fontFamily: F, fontSize: 'clamp(14px,1.6vw,17px)', color: 'rgb(var(--k-w) / 0.65)', margin: 0 }}>
                {isEn ? trainer.titleEn : trainer.title}
              </p>
            </div>
          </div>
        </section>

        {/* Body */}
        <div style={{ maxWidth: 860, margin: '0 auto', padding: 'clamp(32px,6vw,64px) clamp(16px,4vw,48px)' }}>

          {/* Bio */}
          <section style={{ background: 'var(--k-card)', borderRadius: 'var(--k-radius)', padding: '28px 32px', marginBottom: 28, boxShadow: '0 2px 16px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 20, color: INK, marginBottom: 16 }}>
              {tr(<>نبذة عن {name}</>, <>About {name}</>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: INK2, lineHeight: 2, margin: 0, whiteSpace: 'pre-line' }}>
              {isEn ? trainer.fullBioEn : trainer.fullBio}
            </p>
          </section>

          {/* Specialties */}
          <section style={{ background: 'var(--k-card)', borderRadius: 'var(--k-radius)', padding: '24px 32px', marginBottom: 28, boxShadow: '0 2px 16px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 18, color: INK, marginBottom: 14 }}>
              {tr('مجالات التخصّص', 'Areas of expertise')}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(isEn ? trainer.specialtiesEn : trainer.specialties).map((s) => (
                <span key={s} style={{
                  background: honeyMix(12), border: `1px solid ${honeyMix(38)}`,
                  color: HONEY_INK, fontFamily: F, fontSize: 14, fontWeight: 700,
                  padding: '5px 16px', borderRadius: 999,
                }}>
                  {s}
                </span>
              ))}
            </div>
          </section>

          {/* Courses */}
          <section style={{ background: 'var(--k-card)', borderRadius: 'var(--k-radius)', padding: '24px 32px', marginBottom: 40, boxShadow: '0 2px 16px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 18, color: INK, marginBottom: 14 }}>
              {tr('الدورات التي يُدرّسها', 'Courses taught')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {trainer.courses.filter(c => c !== 'public-speaking' && c !== 'masar-khataba').map((c) => (
                <Link key={c} href={COURSE_PATHS[c] ?? '/'} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 18px',
                    background: 'var(--k-card-hi)', borderRadius: 12,
                    border: '1px solid var(--k-card-line)',
                    transition: 'background .15s',
                  }}
                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgb(var(--k-fg) / 0.08)')}
                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'var(--k-card-hi)')}
                  >
                    <span style={{ fontFamily: F, fontWeight: 700, fontSize: 16, color: INK }}>
                      {COURSE_LABELS[c]?.[lang] ?? c}
                    </span>
                    <span style={{ color: HONEY_INK, fontSize: 18 }}>{isEn ? '→' : '←'}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Back */}
          <div style={{ textAlign: 'center' }}>
            <Link href="/trainers" style={{
              fontFamily: F, fontWeight: 700, fontSize: 15, color: INK2,
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              ← {tr('عودة إلى جميع المدرّبين', 'Back to all trainers')}
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
