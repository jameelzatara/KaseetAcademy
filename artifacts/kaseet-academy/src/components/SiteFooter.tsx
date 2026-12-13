// ── Kaseet Academy Site Footer ─────────────────────────────
import { useState, useEffect } from 'react';
import {
  Instagram, Facebook, Linkedin, Youtube, Music2,
  MessageCircle, MapPin, Phone, Mail,
  Clock, ChevronUp,
} from 'lucide-react';
import { Link } from 'wouter';
import logoImg    from '@assets/optimized/kaseet-logo-160.webp';
import wajeezLogo from '@assets/optimized/wajeez-logo-96.webp';
import HomeImage from './HomeImage';
import { useLang } from '@/i18n/LanguageContext';

/* ── JSON-LD — Educational organization and local business ── */
const jsonLd = (isEn: boolean) => ({
  '@context': 'https://schema.org',
  // Same @id as the home page's LocalBusiness (prerender.mjs), so search engines see one business.
  '@id': 'https://kaseet.com/#localbusiness',
  '@type': ['EducationalOrganization', 'LocalBusiness'],
  name: isEn ? 'Kaseet Academy' : 'كاسيت أكاديمي',
  alternateName: isEn ? 'كاسيت أكاديمي' : 'Kaseet Academy',
  url: 'https://kaseet.com',
  description: isEn
    ? 'An academy in Amman offering hands-on training in voice performance, voice-over, podcasting and on-screen media'
    : 'أكاديمية في عمّان للتدريب العملي على الأداء الصوتي والتعليق والبودكاست والإعلام المرئي',
  address: {
    '@type': 'PostalAddress',
    addressLocality: isEn ? 'Amman' : 'عمّان',
    addressCountry: 'JO',
    streetAddress: isEn
      ? '67 Abdul Rahim Al-Haj Mohammad St, Hijazi Al-Bayer Complex, Paris Street'
      : 'شارع باريس، مجمع حجازي البيّر، شارع عبد الرحيم الحاج محمد 67',
  },
  telephone: '+962790234483',
  email: 'info@kaseet.com',
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday'],
      opens: '10:00',
      closes: '20:00',
    },
  ],
  sameAs: [
    'https://www.instagram.com/kaseetmedia/',
    'https://www.facebook.com/kaseetmedia',
    'https://jo.linkedin.com/company/kaseetmedia',
    'https://www.youtube.com/@Kaseetmedia',
  ],
});

/* ── Constants ── */
const F    = 'var(--font-ar)';
const GOLD = '#FFC107';              // icon colour / fills
const GOLD_T = 'var(--k-gold-text)'; // gold as text
// Theme-aware greys (values in the <style> block below)
const T2   = 'var(--ft-t2)';
const T3   = 'var(--ft-t3)';

const SOCIAL = [
  { label: 'Instagram', href: 'https://www.instagram.com/kaseetmedia/',     icon: <Instagram size={17}/> },
  { label: 'Facebook',  href: 'https://www.facebook.com/kaseetmedia',        icon: <Facebook  size={17}/> },
  { label: 'LinkedIn',  href: 'https://jo.linkedin.com/company/kaseetmedia', icon: <Linkedin  size={17}/> },
  { label: 'YouTube',   href: 'https://www.youtube.com/@Kaseetmedia',        icon: <Youtube   size={17}/> },
  { label: 'TikTok',    href: 'https://www.tiktok.com/@.kaseet',             icon: <Music2    size={17}/> },
];

interface NavLink { label: string; en: string; href: string; internal: boolean; gold?: boolean; }

const NAV_LINKS: NavLink[] = [
  { label: 'الرئيسية',                              en: 'Home',                                    href: '/',                  internal: true },
  { label: 'الدورات',                               en: 'Courses',                                 href: '/#courses',          internal: false },
  { label: 'دورة أساسيات التعليق الصوتي',           en: 'Voice-over Fundamentals course',          href: '/courses/voiceover', internal: true },
  { label: 'التدريب الخاص',                         en: 'Private training',                        href: '/private-training',  internal: true },
  { label: 'ماستركلاس الإعلام',                     en: 'Media Masterclass',                       href: '/masterclass-elam',  internal: true },
  { label: 'ماستركلاس التعليق والأداء الصوتي',      en: 'Voice-over & Voice Performance Masterclass', href: '/masterclass-voice', internal: true },
  { label: 'المدرّبون',                              en: 'Trainers',                                href: '/trainers',          internal: true },
  { label: 'أعمال طلاب كاسيت',                      en: 'Kaseet student work',                     href: '/student-work',      internal: true },
  // Events link hidden until there is an upcoming event (the page itself stays at /events).
  // { label: 'الأحداث',                               en: 'Events',                                  href: '/events',            internal: true },
  { label: 'المدوّنة والأدلة',                      en: 'Blog & guides',                           href: '/blog',              internal: true },
  { label: 'الاستشارة المجانية',                    en: 'Free consultation',                       href: '/#consultant',       internal: false },
  { label: 'سمّعنا صوتك',                           en: 'Test your voice',                         href: '/voice-test', internal: true, gold: true },
];

const LEGAL_LINKS = [
  { label: 'سياسة الخصوصية',  en: 'Privacy policy',       href: '/privacy-policy' },
  { label: 'الشروط والأحكام', en: 'Terms & conditions',   href: '/terms' },
  { label: 'سياسة الاسترداد', en: 'Refund policy',        href: '/refund-policy' },
];

const MAPS_URL = 'https://maps.app.goo.gl/WmBQBMA6f3nbb6gn7';

export default function SiteFooter() {
  const [showTop, setShowTop] = useState(false);
  const { tr, isEn } = useLang();

  useEffect(() => {
    const fn = () => setShowTop(window.scrollY > 600);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const baseLinkStyle: React.CSSProperties = {
    fontFamily: F, fontSize: 13.5, color: T2,
    textDecoration: 'none', display: 'block',
    transition: 'color 0.2s',
  };
  const goldLinkStyle: React.CSSProperties = {
    ...baseLinkStyle,
    color: GOLD_T, fontWeight: 700,
  };
  const lEnter = (e: React.MouseEvent<HTMLAnchorElement>) =>
    Object.assign(e.currentTarget.style, { color: GOLD_T });
  const lLeave = (e: React.MouseEvent<HTMLAnchorElement>) =>
    Object.assign(e.currentTarget.style, { color: T2 });
  const goldLeave = (e: React.MouseEvent<HTMLAnchorElement>) =>
    Object.assign(e.currentTarget.style, { color: GOLD_T });

  return (
    <>
      {/* JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(isEn)) }}
      />

      <footer id="footer" className="k-footer" style={{ background: 'var(--k-surface-2)' }}>

        {/* ── Main 4-column grid ── */}
        <div style={{ maxWidth: 1160, margin: '0 auto', padding: '52px 24px 36px' }}>
          <div
            className="footer-4col"
            style={{
              display: 'grid',
              gridTemplateColumns: '1.25fr 1fr 1.15fr 1fr',
              gap: 'clamp(24px,4vw,52px)',
              marginBottom: 44,
            }}
          >

            {/* ── Col 1: Brand ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <HomeImage src={logoImg} alt={tr('كاسيت أكاديمي', 'Kaseet Academy')} width={58} style={{ width: 58, height: 'auto', objectFit: 'contain' }}/>
              <p style={{ fontFamily: F, fontSize: 13.5, color: T2, lineHeight: 1.85, margin: 0, maxWidth: 260 }}>
                {tr('تدريب عملي في الأداء الصوتي والتعليق والبودكاست والإعلام المرئي، في عمّان ومباشرةً عن بُعد.', 'Hands-on training in voice performance, voice-over, podcasting and on-screen media, in Amman and live remote.')}
              </p>

              {/* Social icons */}
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {SOCIAL.map(s => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" title={s.label} aria-label={s.label}
                    style={{
                      width: 34, height: 34, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgb(var(--k-w) / 0.05)', border: '1px solid rgb(var(--k-w) / 0.09)',
                      color: T2, textDecoration: 'none', transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
                      background: 'rgba(255,193,7,0.12)', borderColor: 'rgba(255,193,7,0.40)',
                      color: GOLD_T, boxShadow: '0 0 10px rgba(255,193,7,0.20)',
                    })}
                    onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, {
                      background: 'rgb(var(--k-w) / 0.05)', borderColor: 'rgb(var(--k-w) / 0.09)',
                      color: T2, boxShadow: 'none',
                    })}
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>

            {/* ── Col 2: Quick links ── */}
            <div>
              <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: GOLD_T, margin: '0 0 18px', textAlign: 'start' }}>
                {tr('روابط سريعة', 'Quick links')}
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {NAV_LINKS.map(l => (
                  <li key={l.label}>
                    {l.internal ? (
                      <Link
                        href={l.href}
                        style={l.gold ? goldLinkStyle : baseLinkStyle}
                        onMouseEnter={l.gold ? undefined : lEnter}
                        onMouseLeave={l.gold ? goldLeave : lLeave}
                      >
                        {isEn ? l.en : l.label}
                      </Link>
                    ) : (
                      <a
                        href={l.href}
                        style={l.gold ? goldLinkStyle : baseLinkStyle}
                        onMouseEnter={l.gold ? undefined : lEnter}
                        onMouseLeave={l.gold ? goldLeave : lLeave}
                      >
                        {isEn ? l.en : l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Col 3: Contact ── */}
            <div>
              <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: GOLD_T, margin: '0 0 18px', textAlign: 'start' }}>
                {tr('تواصل معنا', 'Contact us')}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>

                {/* Address — clickable, full address */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                  <MapPin size={14} color={GOLD} style={{ flexShrink: 0, marginTop: 2 }}/>
                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontFamily: F, fontSize: 13, color: T2, lineHeight: 1.65, textDecoration: 'none', transition: 'color .2s' }}
                    onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, { color: GOLD_T })}
                    onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, { color: T2 })}
                  >
                    {tr(
                      <>استوديو كاسيت<br/>شارع باريس، مجمع حجازي البيّر<br/>عمّان، الأردن</>,
                      <>Kaseet Studio<br/>Hijazi Al-Bayer Complex, Paris Street<br/>Amman, Jordan</>,
                    )}
                  </a>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
                  <Phone size={13} color={GOLD} style={{ flexShrink: 0 }}/>
                  <a href="tel:+962790234483"
                    style={{ fontFamily: 'Poppins, sans-serif', fontSize: 12.5, color: T2, textDecoration: 'none', direction: 'ltr' }}>
                    +962 79 023 4483
                  </a>
                  <span style={{ color: T3, fontSize: 12 }}>·</span>
                  <a href="tel:+962771052222"
                    style={{ fontFamily: 'Poppins, sans-serif', fontSize: 12.5, color: T2, textDecoration: 'none', direction: 'ltr' }}>
                    +962 77 105 2222
                  </a>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Mail size={13} color={GOLD} style={{ flexShrink: 0 }}/>
                  <a href="mailto:info@kaseet.com"
                    style={{ fontFamily: 'Poppins, sans-serif', fontSize: 12, color: T2, textDecoration: 'none' }}>
                    info@kaseet.com
                  </a>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                  <Clock size={13} color={GOLD} style={{ flexShrink: 0, marginTop: 2 }}/>
                  <p style={{ fontFamily: F, fontSize: 12, color: T3, margin: 0, lineHeight: 1.75 }}>
                    {tr('السبت – الخميس', 'Saturday – Thursday')}<br/>
                    {tr('10:00 صباحاً – 8:00 مساءً', '10:00 AM – 8:00 PM')}<br/>
                    <span style={{ color: 'var(--ft-t4)' }}>{tr('الجمعة مغلق', 'Closed on Friday')}</span><br/>
                    <span style={{ fontSize: 12, color: 'var(--ft-t5)', display: 'block', marginTop: 3 }}>
                      {tr('جلسات الدورات تُعقد وفق جدول كلّ دفعة، وقد تشمل الجمعة.', 'Course sessions follow each cohort’s schedule and may include Fridays.')}
                    </span>
                  </p>
                </div>

                <a
                  href={`https://wa.me/962771052222?text=${encodeURIComponent(tr('مرحبا، أود التواصل مع كاسيت أكاديمي', "Hello, I'd like to get in touch with Kaseet Academy"))}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    fontFamily: F, fontWeight: 700, fontSize: 13,
                    padding: '9px 16px', borderRadius: 11,
                    background: 'rgba(37,211,102,0.10)',
                    border: '1px solid rgba(37,211,102,0.26)',
                    color: 'var(--ft-green)', textDecoration: 'none', width: 'fit-content',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, { background: 'rgba(37,211,102,0.20)' })}
                  onMouseLeave={e => Object.assign((e.currentTarget as HTMLAnchorElement).style, { background: 'rgba(37,211,102,0.10)' })}
                >
                  <MessageCircle size={15}/>
                  {tr('واتساب', 'WhatsApp')}
                </a>
              </div>
            </div>

            {/* ── Col 4: Wajeez + Apply CTAs ── */}
            <div>
              <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: GOLD_T, margin: '0 0 18px', textAlign: 'start' }}>
                {tr('الاعتماد والتقديم', 'Accreditation & applications')}
              </h4>

              <div style={{
                background: 'rgb(var(--k-w) / 0.04)',
                border: '1px solid rgba(255,193,7,0.15)',
                borderRadius: 14, padding: '16px 14px',
                display: 'flex', flexDirection: 'column', gap: 11,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <a href="https://wajeez.com/" target="_blank" rel="noopener noreferrer" style={{ flexShrink: 0, display: 'block' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 9,
                      background: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <HomeImage src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} style={{ width: 28, height: 28, objectFit: 'contain' }} />
                    </div>
                  </a>
                  <div>
                    <p style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: 'rgb(var(--k-w) / 0.90)', margin: 0 }}>
                      <a href="https://wajeez.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                        {tr('شهادة معتمدة من تطبيق وجيز', 'Certificate accredited by Wajeez')}
                      </a>
                    </p>
                    <p style={{ fontFamily: F, fontSize: 11, color: T3, margin: '2px 0 0' }}>
                      {tr('شريك أكاديمي لكاسيت', "Kaseet's academic partner")}
                    </p>
                  </div>
                </div>

                <div style={{ height: 1, background: 'rgb(var(--k-w) / 0.07)' }}/>

                <p style={{ fontFamily: F, fontSize: 12.5, color: T2, margin: 0, lineHeight: 1.65, textAlign: 'start' }}>
                  {tr('موهبة صوتية أو مدرب محترف؟', 'A voice talent or a professional trainer?')}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <Link
                    href="/apply/voice-talent"
                    style={{
                      display: 'block', textAlign: 'center',
                      fontFamily: F, fontWeight: 700, fontSize: 12,
                      padding: '8px 12px', borderRadius: 9,
                      background: 'rgba(255,193,7,0.10)',
                      border: '1px solid rgba(255,193,7,0.28)',
                      color: GOLD_T, textDecoration: 'none', transition: 'background 0.2s',
                    }}
                    onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) =>
                      Object.assign(e.currentTarget.style, { background: 'rgba(255,193,7,0.20)' })}
                    onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) =>
                      Object.assign(e.currentTarget.style, { background: 'rgba(255,193,7,0.10)' })}
                  >
                    {tr('تقديم موهبة صوتية', 'Apply as a voice talent')}
                  </Link>
                  <Link
                    href="/apply/trainer"
                    style={{
                      display: 'block', textAlign: 'center',
                      fontFamily: F, fontWeight: 700, fontSize: 12,
                      padding: '8px 12px', borderRadius: 9,
                      background: 'rgb(var(--k-w) / 0.05)',
                      border: '1px solid rgb(var(--k-w) / 0.09)',
                      color: 'rgb(var(--k-w) / 0.68)', textDecoration: 'none', transition: 'background 0.2s',
                    }}
                    onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) =>
                      Object.assign(e.currentTarget.style, { background: 'rgb(var(--k-w) / 0.10)' })}
                    onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) =>
                      Object.assign(e.currentTarget.style, { background: 'rgb(var(--k-w) / 0.05)' })}
                  >
                    {tr('تقديم مدرب', 'Apply as a trainer')}
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* ── Divider ── */}
          <div style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(255,193,7,0.18) 50%, transparent)',
            marginBottom: 22,
          }}/>

          {/* ── Legal strip ── */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: 12,
          }}>
            <p style={{ fontFamily: F, fontSize: 12, color: T3, margin: 0 }}>
              {tr('© 2026 بيركلي للصوتيات المسموعة — جميع الحقوق محفوظة', '© 2026 Berkeley Audio. All rights reserved.')}
            </p>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              {LEGAL_LINKS.map(l => (
                <Link
                  key={l.label}
                  href={l.href}
                  style={{ fontFamily: F, fontSize: 11.5, color: T3, textDecoration: 'none', transition: 'color 0.2s' }}
                  onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) =>
                    Object.assign(e.currentTarget.style, { color: 'rgb(var(--k-w) / 0.62)' })}
                  onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) =>
                    Object.assign(e.currentTarget.style, { color: T3 })}
                >
                  {isEn ? l.en : l.label}
                </Link>
              ))}
              <span style={{ fontFamily: 'Poppins, sans-serif', fontSize: 12, color: 'rgb(var(--k-w) / 0.18)', direction: 'ltr' }}>
                kaseet.com
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Back-to-top button ── */}
      {showTop && (
        <button
          onClick={toTop}
          aria-label={tr('العودة إلى الأعلى', 'Back to top')}
          style={{
            position: 'fixed', bottom: 28, insetInlineEnd: 28,
            width: 46, height: 46, borderRadius: '50%',
            background: GOLD, border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 9999,
            boxShadow: '0 4px 20px rgba(255,193,7,0.45)',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
          onMouseEnter={e => Object.assign(e.currentTarget.style, {
            transform: 'translateY(-3px)', boxShadow: '0 8px 28px rgba(255,193,7,0.55)',
          })}
          onMouseLeave={e => Object.assign(e.currentTarget.style, {
            transform: 'translateY(0)', boxShadow: '0 4px 20px rgba(255,193,7,0.45)',
          })}
        >
          <ChevronUp size={22} color="#18202F" strokeWidth={2.5}/>
        </button>
      )}

      <style>{`
        #footer { --ft-t2: rgba(203,213,225,0.60); --ft-t3: rgba(203,213,225,0.36); --ft-t4: rgba(203,213,225,0.28); --ft-t5: rgba(203,213,225,0.22); --ft-green: #4ade80; }
        html[data-theme='light'] #footer { --ft-t2: rgb(var(--k-fg) / 0.70); --ft-t3: rgb(var(--k-fg) / 0.55); --ft-t4: rgb(var(--k-fg) / 0.48); --ft-t5: rgb(var(--k-fg) / 0.42); --ft-green: #15803d; }
        @media (max-width: 767px) {
          .footer-4col { grid-template-columns: 1fr !important; }
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .footer-4col { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </>
  );
}
