// ── 404 Not Found — Branded ─────────────────────────────────
import { Link } from 'wouter';
import { Mic } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

export default function NotFoundPage() {
  const { tr } = useLang();
  const { isLight } = useTheme();
  usePageMeta({
    title: tr('الصفحة غير موجودة', 'Page not found'),
    description: tr('الصفحة التي تبحث عنها غير موجودة أو تم نقلها.', "The page you're looking for doesn't exist or has moved."),
    noIndex: true,
  });

  return (
    <div style={{ minHeight: '100dvh', background: isLight ? 'var(--k-bg)' : '#0D0B14', display: 'flex', flexDirection: 'column' }}>

      <main id="main" style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '120px 24px 60px', textAlign: 'center',
      }}>
        {/* Palette-gradient 404 */}
        <div className="k-grad-text" style={{
          fontFamily: 'Poppins, sans-serif', fontWeight: 900,
          fontSize: 'clamp(80px,14vw,140px)',
          lineHeight: 1,
          opacity: 0.22, userSelect: 'none',
          letterSpacing: '-4px',
        }} aria-hidden="true">
          404
        </div>

        {/* Icon */}
        <div style={{ marginTop: -20, color: '#FFC107' }}><Mic size={52} strokeWidth={1.6} aria-hidden="true" /></div>

        {/* Message */}
        <h1 style={{
          fontFamily: 'var(--font-ar)', fontWeight: 900,
          fontSize: 'clamp(22px,3.5vw,36px)',
          color: 'rgb(var(--k-fg) / 0.95)', margin: '20px 0 12px',
        }}>
          {tr('الصفحة التي تبحث عنها لم تُسجَّل!', "This page didn't make the recording!")}
        </h1>
        <p style={{
          fontFamily: 'var(--font-ar)', fontWeight: 400,
          fontSize: 'clamp(14px,1.6vw,17px)',
          color: 'rgb(var(--k-fg) / 0.50)', maxWidth: 480,
          lineHeight: 1.8, margin: '0 0 40px',
        }}>
          {tr('يبدو أن هذه الصفحة غير موجودة أو تم نقلها. استعرض ماستركلاساتنا أدناه أو تواصل معنا.', "It looks like this page doesn't exist or has moved. Browse our masterclasses below or get in touch.")}
        </p>

        {/* CTAs */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex', alignItems: 'center',
              fontFamily: 'var(--font-ar)', fontWeight: 700,
              fontSize: 15, padding: '12px 28px', borderRadius: 12,
              background: '#FFC107', color: '#121927',
              textDecoration: 'none',
              boxShadow: '0 4px 20px rgba(255,193,7,0.35)',
            }}
          >
            {tr('العودة للرئيسية', 'Back to home')}
          </Link>
          <Link
            href="/masterclass-voice"
            style={{
              display: 'inline-flex', alignItems: 'center',
              fontFamily: 'var(--font-ar)', fontWeight: 600,
              fontSize: 15, padding: '12px 28px', borderRadius: 12,
              background: 'rgb(var(--k-w) / 0.06)',
              border: '1px solid rgb(var(--k-w) / 0.15)',
              color: 'rgb(var(--k-fg) / 0.80)',
              textDecoration: 'none',
            }}
          >
            {tr('ماستركلاس الأداء الصوتي', 'Voice performance Masterclass')}
          </Link>
          <Link
            href="/masterclass-elam"
            style={{
              display: 'inline-flex', alignItems: 'center',
              fontFamily: 'var(--font-ar)', fontWeight: 600,
              fontSize: 15, padding: '12px 28px', borderRadius: 12,
              background: 'rgb(var(--k-w) / 0.06)',
              border: '1px solid rgb(var(--k-w) / 0.15)',
              color: 'rgb(var(--k-fg) / 0.80)',
              textDecoration: 'none',
            }}
          >
            {tr('ماستركلاس الإعلام', 'Media Masterclass')}
          </Link>
        </div>
      </main>
    </div>
  );
}
