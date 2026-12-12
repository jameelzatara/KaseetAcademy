// ── Free Consultation Section — ياقوت الخشاشنة المستشارة التعليمية ───
import consultantImg from '@assets/optimized/auto/consultant_1785431795181.webp';
import HomeImage from './HomeImage';
import { MessageCircle } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

const GOLD = 'var(--k-gold-text)';   // gold as text

const BENEFITS = [
  'تقييم شامل لمستواك الصوتي والإعلامي',
  'ترشيح البرنامج والأستاذ الأنسب لأهدافك',
  'خطة عمل واضحة بدون أي التزام مالي',
];
const BENEFITS_EN = [
  'A full assessment of your voice and media skills',
  'The programme and trainer best suited to your goals',
  'A clear action plan, with no financial commitment',
];

export default function ConsultationSection() {
  const { tr, isEn } = useLang();
  const { isLight } = useTheme();
  const waText = tr('مرحبا، أود حجز استشارة تعليمية مجانية', "Hello, I'd like to book a free consultation");
  return (
    <section id="consultant" className="sec sec--advisor section-block relative overflow-hidden">
      {/* ── Scan lines geometry (right edge) ── */}
      <div className="geo" aria-hidden="true">
        <svg viewBox="0 0 280 400" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{position:'absolute',right:0,top:'50%',transform:'translateY(-50%)',width:'16%',minWidth:80,height:'auto',opacity:0.55}}>
          {Array.from({length:22}).map((_, i) => (
            <line key={i}
              x1={0} y1={i * 18} x2={280} y2={i * 18}
              stroke={i % 4 === 0 ? 'rgb(var(--k-w) / .07)' : 'rgb(var(--k-w) / .03)'}
              strokeWidth={i % 4 === 0 ? 1.2 : 0.7}/>
          ))}
        </svg>
      </div>

      {/* Gold radial glow */}
      <div className="absolute pointer-events-none" style={{
        top: -60, left: '50%', transform: 'translateX(-50%)',
        width: '60%', height: 220,
        background: 'radial-gradient(ellipse at top, color-mix(in srgb, var(--k-teal) 9%, transparent) 0%, transparent 70%)',
      }} />

      <div className="relative z-10 mx-auto px-4" style={{ maxWidth: 1160 }}>

        {/* ── Compact unified card ── */}
        <div className="advisor-card" style={{
          background:          isLight ? 'rgba(255,255,255,0.78)' : 'rgba(49,61,84,0.55)',
          border:              '1px solid rgb(var(--k-w) / 0.10)',
          borderRadius:        24,
          padding:             'clamp(24px,3vw,40px) clamp(24px,4vw,48px)',
          boxShadow:           '0 20px 60px rgb(var(--k-shadow) / 0.35), inset 0 1px 0 rgb(var(--k-w) / 0.06)',
          backdropFilter:      'blur(8px)',
          WebkitBackdropFilter:'blur(8px)',
        }}>

          {/* ── 2-column RTL grid ── */}
          <div className="consult-banner-grid" style={{
            display:             'grid',
            gridTemplateColumns: '1fr 320px',
            gap:                 'clamp(28px,4vw,60px)',
            alignItems:          'center',
          }}>

            {/* ── RIGHT COLUMN: all text content ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, textAlign: 'start' }}>

              {/* Badge */}
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '5px 14px', borderRadius: 999,
                  background: 'color-mix(in srgb, var(--k-teal) 12%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--k-teal) 38%, transparent)',
                  color: 'var(--k-teal-t)', fontSize: 13, fontWeight: 800,
                }}>
                  ✦ {tr('استشارة مجانية', 'Free consultation')}
                </span>
              </div>

              {/* Heading */}
              <h2 style={{
                margin: 0,
                fontSize: 'clamp(22px,3.2vw,36px)',
                fontWeight: 900,
                lineHeight: 1.3,
                color: 'rgb(var(--k-fg) / 0.97)',
              }}>
                {tr(
                  <>لا تعرف{' '}<span className="k-grad-text">من أين تبدأ؟</span></>,
                  <>Not sure{' '}<span className="k-grad-text">where to start?</span></>,
                )}
              </h2>
              <p style={{ margin: 0, fontSize: 'clamp(15px,1.4vw,17px)', lineHeight: 1.8, color: 'rgb(var(--k-fg) / 0.78)' }}>
                {tr('جلسة مجانية مع مدرّب يسمع صوتك، ويقول لك بصراحة أي دورة تناسبك.', 'A free session with a trainer who listens to your voice and tells you honestly which course fits you.')}
              </p>

              {/* Benefits */}
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(isEn ? BENEFITS_EN : BENEFITS).map((b, i) => (
                  <li key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                  }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                      background: 'color-mix(in srgb, var(--k-teal) 14%, transparent)', border: '1px solid color-mix(in srgb, var(--k-teal) 40%, transparent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: GOLD, fontSize: 12, fontWeight: 900,
                    }}>✓</span>
                    <span style={{
                      fontSize: 15, fontWeight: 500,
                      color: 'rgb(var(--k-fg) / 0.80)', lineHeight: 1.6,
                    }}>{b}</span>
                  </li>
                ))}
              </ul>

              {/* CTAs */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <a
                  href={`https://wa.me/962771052222?text=${encodeURIComponent(waText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 10,
                    fontWeight: 600, fontSize: 15,
                    height: 46, padding: '0 24px', borderRadius: 12,
                    background: '#065f46', color: '#fff',
                    textDecoration: 'none',
                    boxShadow: '0 4px 20px rgba(6,95,70,0.40)',
                    border: '1px solid rgba(74,222,128,0.25)',
                    transition: 'transform 250ms, box-shadow 250ms, background 250ms',
                  }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
                    transform: 'translateY(-2px)', background: '#047857',
                    boxShadow: '0 8px 28px rgba(6,95,70,0.55), 0 0 24px rgba(74,222,128,0.18)',
                  })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
                    transform: 'none', background: '#065f46',
                    boxShadow: '0 4px 20px rgba(6,95,70,0.40)',
                  })}
                >
                  {tr('تحدّث مع ياقوت عبر واتساب', 'Chat with Yaqoot on WhatsApp')}
                  <MessageCircle size={18} style={{ flexShrink: 0 }} />
                </a>

                <button style={{
                  fontWeight: 600, fontSize: 15,
                  color: 'rgb(var(--k-fg) / 0.55)',
                  background: 'transparent',
                  border: '1px solid rgb(var(--k-w) / 0.18)',
                  borderRadius: 12, height: 46, padding: '0 20px',
                  cursor: 'pointer',
                  transition: 'color 250ms, border-color 250ms, background 250ms',
                }}
                  onMouseEnter={e => Object.assign(e.currentTarget.style, { color: 'var(--k-teal-t)', borderColor: 'color-mix(in srgb, var(--k-teal) 50%, transparent)', background: 'rgb(var(--k-w) / 0.04)' })}
                  onMouseLeave={e => Object.assign(e.currentTarget.style, { color: 'rgb(var(--k-fg) / 0.55)', borderColor: 'rgb(var(--k-w) / 0.18)', background: 'transparent' })}
                >
                  {tr('استكشف كل البرامج', 'Explore all programmes')}
                </button>
              </div>
            </div>

            {/* ── LEFT COLUMN: ياقوت card ── */}
            <div style={{
              background: 'rgb(var(--k-w) / 0.035)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 20,
              border: '1px solid rgb(var(--k-w) / 0.06)',
              padding: '2rem',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 16,
              boxShadow: '0 10px 30px rgb(var(--k-shadow) / 0.25)',
            }}>

              {/* Avatar with glow ring */}
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute', inset: -6, borderRadius: '50%',
                  boxShadow: '0 0 40px 8px color-mix(in srgb, var(--k-teal) 22%, transparent)',
                  pointerEvents: 'none',
                }} />
                <HomeImage
                  src={consultantImg}
                  alt={tr('ياقوت الخشاشنة — المستشارة التعليمية', 'Yaqoot Al-Khashashneh, education advisor')}
                  width={140}
                  height={140}
                  style={{
                    width: 140, height: 140, borderRadius: '50%',
                    objectFit: 'cover', objectPosition: 'center top',
                    border: '3px solid color-mix(in srgb, var(--k-teal) 65%, transparent)',
                    boxShadow: '0 8px 24px rgb(var(--k-shadow) / 0.30)',
                    display: 'block',
                  }}
                />
              </div>

              {/* Name + title */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 800, fontSize: 19, color: 'rgb(var(--k-fg) / 0.95)' }}>
                  {tr('ياقوت الخشاشنة', 'Yaqoot Al-Khashashneh')}
                </div>
                <div style={{ fontSize: 12.5, color: 'rgb(var(--k-fg) / 0.52)', marginTop: 4 }}>
                  {tr('المستشارة التعليمية — كاسيت أكاديمي', 'Education advisor, Kaseet Academy')}
                </div>
              </div>

              {/* Online status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '6px 16px', borderRadius: 999,
                  background: isLight ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.55)',
                  border: '1px solid rgba(74,222,128,0.35)',
                }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                    background: '#4ade80', boxShadow: '0 0 8px rgba(74,222,128,0.9)',
                  }} />
                  <span style={{ fontWeight: 600, fontSize: 12, color: 'rgb(var(--k-fg) / 0.90)' }}>
                    {tr('متاحة للإجابة عن استفساراتك', 'Available to answer your questions')}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'rgb(var(--k-fg) / 0.38)', textAlign: 'center', lineHeight: 1.6 }}>
                  {tr('السبت – الخميس · 10:00 صباحاً – 8:00 مساءً', 'Saturday – Thursday · 10:00 AM – 8:00 PM')}
                </div>
              </div>
            </div>
          </div>

        </div>{/* end unified card */}
      </div>

      <style>{`
        @media (max-width: 767px) {
          .consult-banner-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
