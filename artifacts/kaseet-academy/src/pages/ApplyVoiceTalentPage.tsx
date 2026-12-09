// ── Apply — Voice Talent Page ─────────────────────────────────
import { useState } from 'react';
import SiteFooter from '@/components/SiteFooter';
import Navbar from '@/components/Navbar';
import { CheckCircle, ChevronDown, Home, ArrowLeft } from 'lucide-react';
import { GOLD, OFF, F, INNER } from './shared/coursePageHelpers';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import { usePageMeta } from '@/hooks/usePageMeta';

const GT   = 'var(--k-gold-text)';   // gold used as text
const MUT  = 'var(--k-mut)';
const LT   = 'var(--k-lt)';
const CARD = 'rgb(var(--k-w) / 0.04)';
const CBR  = 'rgb(var(--k-w) / 0.08)';
const GS   = 'rgba(255,193,7,0.09)';
const GL   = 'rgba(255,193,7,0.26)';

type FormData = {
  fullName: string; city: string; phone: string; email: string; age: string;
  experience: string; sampleLink: string;
  tracks: string[]; goal: string; howFound: string; notes: string;
};

const INITIAL: FormData = {
  fullName: '', city: '', phone: '', email: '', age: '',
  experience: '', sampleLink: '',
  tracks: [], goal: '', howFound: '', notes: '',
};

// `value` is what the server receives (keep Arabic); `en` is only the English label.
type Opt = { value: string; en: string };
const TRACK_OPTIONS: Opt[] = [
  { value: 'التعليق الصوتي',               en: 'Voice-over' },
  { value: 'الإعلام والتقديم التلفزيوني',   en: 'Media & TV presenting' },
  { value: 'الخطابة والتواصل',              en: 'Public speaking & communication' },
  { value: 'البودكاست والمحتوى الصوتي',     en: 'Podcasting & audio content' },
];
const EXP_OPTIONS: Opt[] = [
  { value: 'مبتدئ — لا خبرة مسبقة',     en: 'Beginner — no previous experience' },
  { value: 'متوسط — بعض التجارب',       en: 'Intermediate — some experience' },
  { value: 'محترف — عمل احترافي سابق',  en: 'Professional — previous paid work' },
];
const HOW_OPTIONS: Opt[] = [
  { value: 'إنستغرام',    en: 'Instagram' },
  { value: 'واتساب',      en: 'WhatsApp' },
  { value: 'توصية شخص',   en: 'Someone recommended you' },
  { value: 'يوتيوب',      en: 'YouTube' },
  { value: 'تيك توك',     en: 'TikTok' },
  { value: 'بحث Google',  en: 'Google search' },
  { value: 'أخرى',        en: 'Other' },
];

const AR_DIGITS = ['١', '٢', '٣', '٤', '٥'];

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontFamily: F, fontWeight: 700, fontSize: 13.5, color: 'rgb(var(--k-w) / 0.82)' }}>
        {label}{required && <span style={{ color: GT, marginInlineStart: 3 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  fontFamily: F, fontSize: 14.5, color: OFF,
  background: 'rgb(var(--k-w) / 0.05)', border: `1px solid ${CBR}`,
  borderRadius: 10, padding: '12px 16px', outline: 'none',
  transition: 'border-color 0.2s',
};

export default function ApplyVoiceTalentPage() {
  const { tr, isEn, dir } = useLang();
  const { isLight } = useTheme();
  const [form, setForm]           = useState<FormData>(INITIAL);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  usePageMeta({
    title:       { ar: 'انضم إلى مجتمع كاسيت الصوتي', en: 'Join the Kaseet voice community' },
    description: {
      ar: 'أخبرنا عن موهبتك الصوتية وسنساعدك في اختيار المسار الأنسب — من التعليق الصوتي إلى الإعلام والبودكاست.',
      en: 'Tell us about your voice and we will help you choose the right track — from voice-over to media and podcasting.',
    },
  });

  const canvasBg = isLight ? { background: 'var(--k-bg)' } : undefined;
  const num = (i: number) => (isEn ? String(i + 1) : AR_DIGITS[i]);
  const label = (o: Opt) => (isEn ? o.en : o.value);

  const selectStyle: React.CSSProperties = {
    ...inputStyle,
    width: '100%',
    appearance: 'none',
    WebkitAppearance: 'none',
    MozAppearance: 'none',
    paddingInlineEnd: 40,
    cursor: 'pointer',
    background: isLight ? 'var(--k-surface)' : 'rgba(16,25,34,0.98)',
    color: OFF,
  };
  const chevron = (
    <ChevronDown size={16} color="currentColor"
      style={{ position: 'absolute', insetInlineEnd: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'rgb(var(--k-w) / 0.40)' }} />
  );

  const set = (k: keyof FormData, v: string) =>
    setForm(prev => ({ ...prev, [k]: v }));

  const toggleTrack = (t: string) => {
    setForm(prev => ({
      ...prev,
      tracks: prev.tracks.includes(t) ? prev.tracks.filter(x => x !== t) : [...prev.tracks, t],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.email || !form.experience) return;
    setLoading(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/apply/voice-talent', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error('Application request failed');
      setSubmitted(true);
    } catch {
      setSubmitError(tr(
        'تعذّر إرسال طلبك حالياً. يرجى التأكد من الاتصال ثم المحاولة مرة أخرى.',
        'We couldn’t send your application right now. Please check your connection and try again.',
      ));
    } finally {
      setLoading(false);
    }
  };

  const sectionHead = (i: number, title: string, mb = 22) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: mb }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: GS, border: `1px solid ${GL}`, fontFamily: F, fontWeight: 700, fontSize: 12, color: GT, flexShrink: 0 }}>{num(i)}</span>
      <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 16, color: GT, margin: 0 }}>{title}</h2>
    </div>
  );

  /* ── Success ── */
  if (submitted) {
    return (
      <div dir={dir} className="page-masar-canvas" style={{ fontFamily: F, color: OFF, minHeight: '100vh', display: 'flex', flexDirection: 'column', ...canvasBg }}>
        <Navbar />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 24px 80px' }}>
          <div style={{ textAlign: 'center', maxWidth: 520, position: 'relative', zIndex: 3 }}>
            <CheckCircle size={52} color={GOLD} style={{ marginBottom: 20 }} />
            <h1 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(26px,4vw,36px)', color: OFF, margin: '0 0 16px' }}>
              {tr('شكراً! وصل طلبك بنجاح 🎙️', 'Thank you! Your application is in 🎙️')}
            </h1>
            <p style={{ fontFamily: F, fontSize: 15.5, color: MUT, lineHeight: 1.85, margin: '0 0 32px' }}>
              {tr(
                'تلقّينا طلب تقديمك وسيتواصل معك فريقنا خلال ٢–٣ أيام عمل لتحديد الخطوة التالية.',
                'We have received your application. Our team will contact you within 2–3 working days about the next step.',
              )}
            </p>
            <a href="/" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              fontFamily: F, fontWeight: 700, fontSize: 14,
              padding: '12px 28px', borderRadius: 12,
              background: GS, border: `1px solid ${GL}`,
              color: GT, textDecoration: 'none',
            }}>
              <ArrowLeft size={14} /> {tr('العودة إلى الرئيسية', 'Back to home')}
            </a>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  /* ── Form ── */
  return (
    <div dir={dir} className="page-masar-canvas" style={{ fontFamily: F, color: OFF, minHeight: '100vh', overflowX: 'hidden', ...canvasBg }}>
      <style>{`
        @media (max-width: 768px) {
          .vt-hero-grid { grid-template-columns: 1fr !important; }
          .vt-hero-img  { display: none !important; }
          .vt-form-2col { grid-template-columns: 1fr !important; }
        }
        .vt-input:focus  { border-color: rgba(255,193,7,0.55) !important; }
        .vt-select:focus { border-color: rgba(255,193,7,0.55) !important; outline: none; }
        .vt-select option { background: #101922; color: #fff; }
        html[data-theme='light'] .vt-select option { background: #FFFFFF; color: #18202F; }
        .vt-track-btn:hover { border-color: rgba(255,193,7,0.35) !important; }
        :focus-visible { outline: 2px solid #FFC107 !important; outline-offset: 3px !important; border-radius: 4px !important; }
      `}</style>

      <Navbar />

      {/* ── Hero ── */}
      <section className="sec sec--hero" style={{ padding: '0 0 80px' }}>

        {/* ── Foam bubble geometry (right edge) ── */}
        <div className="geo" aria-hidden="true">
          <svg viewBox="0 0 260 280" fill="none" xmlns="http://www.w3.org/2000/svg"
            style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', width: '11%', minWidth: 60, height: 'auto', opacity: 0.7 }}>
            {[0,1,2,3,4,5].flatMap(row =>
              [0,1,2,3,4].map(col => (
                <circle key={`${row}-${col}`}
                  cx={col * 48 + (row % 2) * 24 + 10}
                  cy={row * 44 + 10}
                  r={6}
                  fill={`rgba(255,193,7,${0.08 + ((row + col) % 3) * 0.04})`}
                />
              ))
            )}
          </svg>
          {/* Audio waveform — bottom */}
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none" fill="none"
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, width: '100%', height: 80 }}>
            <path d="M0 50 C200 10 400 65 600 40 S1000 10 1200 40 S1440 55 1440 50"
              stroke="rgba(255,193,7,.07)" strokeWidth="1.5" fill="none"/>
            <path d="M0 40 C200 65 400 10 600 40 S1000 65 1200 40 S1440 25 1440 40"
              stroke="rgba(74,130,196,.05)" strokeWidth="1" fill="none"/>
          </svg>
        </div>

        <div style={INNER}>

          {/* breadcrumb */}
          <nav aria-label={tr('مسار التنقل', 'Breadcrumb')} style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 96, marginBottom: 32 }}>
            <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 12.5, color: MUT, textDecoration: 'none' }}>
              <Home size={12} strokeWidth={2} /> {tr('الرئيسية', 'Home')}
            </a>
            <span style={{ color: 'rgb(var(--k-w) / 0.20)', fontSize: 11 }}>/</span>
            <span style={{ fontFamily: F, fontSize: 12.5, color: GT }}>{tr('تقديم موهبة صوتية', 'Voice talent application')}</span>
          </nav>

          <div className="vt-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1.12fr 0.88fr', gap: 52, alignItems: 'center', position: 'relative', zIndex: 3 }}>

            {/* text */}
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: GS, border: `1px solid ${GL}`, color: GT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999, marginBottom: 20 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: GOLD, flexShrink: 0 }} /> {tr('تقديم موهبة صوتية', 'Voice talent application')}
              </div>

              <h1 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(34px,5vw,58px)', lineHeight: 1.22, letterSpacing: -1.2, margin: '0 0 0', color: OFF }}>
                {tr(
                  <>انضم إلى مجتمع كاسيت{' '}<br /><span style={{ color: GT }}>الصوتي</span></>,
                  <>Join the Kaseet{' '}<br /><span style={{ color: GT }}>voice community</span></>,
                )}
              </h1>

              <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 520, marginTop: 16, lineHeight: 1.85 }}>
                {tr(
                  'أخبرنا عن موهبتك الصوتية وسنساعدك في اختيار المسار الأنسب — من التعليق الصوتي إلى الإعلام والبودكاست.',
                  'Tell us about your voice and we’ll help you choose the right track — from voice-over to media and podcasting.',
                )}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                {(isEn
                  ? ['4 tracks to choose from', 'Beginners and pros welcome', 'Reply within 2–3 days', 'Free personal assessment']
                  : ['٤ مسارات للاختيار', 'مبتدئ ومحترف مرحّب', 'رد خلال ٢–٣ أيام', 'تقييم شخصي مجاني']
                ).map(txt => (
                  <span key={txt} style={{ display: 'inline-flex', alignItems: 'center', background: 'rgb(var(--k-w) / 0.04)', border: `1px solid ${CBR}`, padding: '9px 14px', borderRadius: 10, fontFamily: F, fontSize: 13, color: LT }}>
                    {txt}
                  </span>
                ))}
              </div>
            </div>

            {/* cover image */}
            <div className="vt-hero-img" style={{ position: 'relative', maxWidth: 380, marginInline: 'auto', width: '100%' }}>
              <div style={{ position: 'absolute', inset: '-14% -10% -8%', borderRadius: 40, background: `radial-gradient(ellipse at 50% 40%, rgba(255,193,7,.22), transparent 68%)`, filter: 'blur(8px)', zIndex: 0 }} />
              <div style={{ position: 'relative', borderRadius: 26, overflow: 'hidden', border: `1px solid ${GL}`, aspectRatio: '3/4', boxShadow: `0 34px 90px rgb(var(--k-shadow) / ${isLight ? '.18' : '.55'})`, zIndex: 1 }}>
                <img
                  src="/voice-talent-cover.jpg"
                  alt={tr('استوديو تسجيل كاسيت', 'Kaseet recording studio')}
                  fetchPriority="high"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 35%', display: 'block' }}
                />
                {/* photo overlay — stays dark in both themes */}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(16,25,34,.92) 0%, rgba(16,25,34,.28) 35%, transparent 60%)' }} />
                <span style={{ position: 'absolute', top: 18, insetInlineStart: 18, zIndex: 3, display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(16,25,34,.74)', backdropFilter: 'blur(6px)', border: `1px solid ${GL}`, color: GOLD, fontSize: 11.5, fontWeight: 700, fontFamily: F, padding: '7px 13px', borderRadius: 999 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: GOLD }} />
                  {tr('استوديو كاسيت الأكاديمي', 'Kaseet Academy Studio')}
                </span>
                <div style={{ position: 'absolute', inset: 'auto 0 0 0', zIndex: 3, padding: '22px 22px 24px' }}>
                  <span style={{ fontFamily: F, fontSize: 36, fontWeight: 700, color: GOLD, lineHeight: 0.95 }}>🎙️</span>
                  <div style={{ fontFamily: F, fontSize: 12.5, color: '#C8D3E2', marginTop: 6 }}>{tr('صوتك بداية رحلتك', 'Your voice is where the journey starts')}</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── Form sections ── */}
      <section className="sec sec--faq" style={{ padding: '0 0 96px' }}>
        <div style={{ ...INNER, position: 'relative', zIndex: 3, maxWidth: 760 }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* ١ — Personal */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(0, tr('المعلومات الشخصية', 'Personal details'))}
              <div className="vt-form-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label={tr('الاسم الكامل', 'Full name')} required>
                  <input className="vt-input" value={form.fullName} onChange={e => set('fullName', e.target.value)}
                    required placeholder={tr('اسمك الكامل', 'Your full name')} style={inputStyle} />
                </Field>
                <Field label={tr('المدينة', 'City')} required>
                  <input className="vt-input" value={form.city} onChange={e => set('city', e.target.value)}
                    required placeholder={tr('عمّان، بيروت...', 'Amman, Beirut...')} style={inputStyle} />
                </Field>
                <Field label={tr('رقم الهاتف (واتساب)', 'Phone number (WhatsApp)')} required>
                  <input className="vt-input" value={form.phone} onChange={e => set('phone', e.target.value)}
                    required type="tel" placeholder="+962 7X XXX XXXX"
                    style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
                <Field label={tr('البريد الإلكتروني', 'Email')} required>
                  <input className="vt-input" value={form.email} onChange={e => set('email', e.target.value)}
                    required type="email" placeholder="your@email.com"
                    style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
                <Field label={tr('العمر', 'Age')}>
                  <input className="vt-input" value={form.age} onChange={e => set('age', e.target.value)}
                    type="number" min="14" max="80" placeholder={tr('مثال: 25', 'e.g. 25')} style={inputStyle} />
                </Field>
              </div>
            </div>

            {/* ٢ — Background */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(1, tr('الخلفية الصوتية', 'Your voice background'))}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label={tr('مستوى خبرتك الصوتية', 'Your voice experience level')} required>
                  <div style={{ position: 'relative' }}>
                    <select className="vt-select" value={form.experience} onChange={e => set('experience', e.target.value)}
                      required style={selectStyle}>
                      <option value="">{tr('اختر مستواك الحالي', 'Choose your current level')}</option>
                      {EXP_OPTIONS.map(o => <option key={o.value} value={o.value}>{label(o)}</option>)}
                    </select>
                    {chevron}
                  </div>
                </Field>
                <Field label={tr('رابط عيّنة صوتية أو حساب إنستغرام (اختياري)', 'Link to a voice sample or Instagram account (optional)')}>
                  <input className="vt-input" value={form.sampleLink} onChange={e => set('sampleLink', e.target.value)}
                    type="url" placeholder="https://..." style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
              </div>
            </div>

            {/* ٣ — Tracks */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(2, tr('المسارات التي تهمّك', 'Tracks you are interested in'), 8)}
              <p style={{ fontFamily: F, fontSize: 13, color: MUT, margin: '0 0 16px', marginInlineEnd: 42 }}>{tr('يمكنك اختيار أكثر من مسار', 'You can choose more than one track')}</p>
              <div className="vt-form-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                {TRACK_OPTIONS.map(o => {
                  const active = form.tracks.includes(o.value);
                  return (
                    <button key={o.value} type="button" onClick={() => toggleTrack(o.value)} className="vt-track-btn" style={{
                      fontFamily: F, fontWeight: 700, fontSize: 13.5,
                      padding: '12px 14px', borderRadius: 10, cursor: 'pointer', textAlign: 'start',
                      background: active ? 'rgba(255,193,7,0.12)' : 'rgb(var(--k-w) / 0.04)',
                      border: `1px solid ${active ? 'rgba(255,193,7,0.45)' : CBR}`,
                      color: active ? GT : LT, transition: 'all 0.18s',
                    }}>{label(o)}</button>
                  );
                })}
              </div>
            </div>

            {/* ٤ — Goal */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(3, tr('هدفك من الانضمام', 'Your goal'))}
              <Field label={tr('أخبرنا عن هدفك', 'Tell us about your goal')} required>
                <textarea className="vt-input" value={form.goal} onChange={e => set('goal', e.target.value)}
                  required rows={4} placeholder={tr('ما الذي تأمل في تحقيقه بعد الانتهاء من البرنامج؟', 'What do you hope to achieve once you finish the programme?')}
                  style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.75 }} />
              </Field>
            </div>

            {/* ٥ — Additional */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(4, tr('معلومات إضافية', 'Additional information'))}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label={tr('كيف عرفت عن كاسيت أكاديمي؟', 'How did you hear about Kaseet Academy?')}>
                  <div style={{ position: 'relative' }}>
                    <select className="vt-select" value={form.howFound} onChange={e => set('howFound', e.target.value)}
                      style={selectStyle}>
                      <option value="">{tr('اختر...', 'Choose...')}</option>
                      {HOW_OPTIONS.map(o => <option key={o.value} value={o.value}>{label(o)}</option>)}
                    </select>
                    {chevron}
                  </div>
                </Field>
                <Field label={tr('أي ملاحظات أو أسئلة إضافية (اختياري)', 'Any other notes or questions (optional)')}>
                  <textarea className="vt-input" value={form.notes} onChange={e => set('notes', e.target.value)}
                    rows={3} placeholder={tr('أي شيء آخر تودّ إضافته...', 'Anything else you would like to add...')}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.75 }} />
                </Field>
              </div>
            </div>

            {submitError && (
              <p role="alert" style={{ margin: 0, padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(248,113,113,0.34)', color: isLight ? '#B91C1C' : '#fecaca', fontFamily: F, fontSize: 13.5, lineHeight: 1.7 }}>
                {submitError}
              </p>
            )}

            {/* Submit */}
            <button type="submit" disabled={loading} style={{
              fontFamily: F, fontWeight: 800, fontSize: 16,
              padding: '16px 32px', borderRadius: 14,
              background: loading ? 'rgba(255,193,7,0.50)' : GOLD,
              border: 'none', color: '#18202F',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              boxShadow: loading ? 'none' : '0 4px 20px rgba(255,193,7,0.28)',
              transition: 'all 0.2s',
            }}>
              {loading ? tr('جاري الإرسال...', 'Sending...') : tr('إرسال طلب التقديم 🎙️', 'Submit application 🎙️')}
            </button>

            <p style={{ fontFamily: F, fontSize: 12, color: isLight ? MUT : 'rgba(203,213,225,0.40)', textAlign: 'center', margin: 0 }}>
              {tr('بالإرسال توافق على', 'By submitting, you agree to the')}{' '}
              <a href="/terms" style={{ color: isLight ? GT : 'rgba(255,193,7,0.65)', textDecoration: 'none' }}>{tr('الشروط والأحكام', 'Terms & conditions')}</a>
              {' '}{tr('و', 'and')}{' '}
              <a href="/privacy-policy" style={{ color: isLight ? GT : 'rgba(255,193,7,0.65)', textDecoration: 'none' }}>{tr('سياسة الخصوصية', 'Privacy policy')}</a>
            </p>

          </form>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
