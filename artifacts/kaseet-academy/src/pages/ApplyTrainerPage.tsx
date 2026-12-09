// ── Apply — Trainer Page ──────────────────────────────────────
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
const CBR  = 'rgb(var(--k-w) / 0.08)';
const CARD = 'rgb(var(--k-w) / 0.04)';
const GS   = 'rgba(255,193,7,0.09)';
const GL   = 'rgba(255,193,7,0.26)';

type FormData = {
  fullName: string; email: string; phone: string; city: string;
  specializations: string[]; yearsExp: string; notableWork: string;
  portfolio: string; social: string;
  availability: string[]; teachingFormat: string;
  whyKaseet: string; notes: string;
};

const INITIAL: FormData = {
  fullName: '', email: '', phone: '', city: '',
  specializations: [], yearsExp: '', notableWork: '',
  portfolio: '', social: '',
  availability: [], teachingFormat: '',
  whyKaseet: '', notes: '',
};

// `value` is what the server receives (keep Arabic); `en` is only the English label.
type Opt = { value: string; en: string };
const SPEC_OPTIONS: Opt[] = [
  { value: 'التعليق الصوتي',               en: 'Voice-over' },
  { value: 'الإعلام والتقديم التلفزيوني',   en: 'Media & TV presenting' },
  { value: 'الخطابة والتواصل العام',        en: 'Public speaking & communication' },
  { value: 'التمثيل الصوتي',               en: 'Voice acting' },
  { value: 'البودكاست والمحتوى الرقمي',     en: 'Podcasting & digital content' },
  { value: 'اللغة العربية والنطق',          en: 'Arabic language & pronunciation' },
  { value: 'أخرى',                         en: 'Other' },
];
const AVAIL_OPTIONS: Opt[] = [
  { value: 'أيام الأسبوع (السبت–الأربعاء)', en: 'Weekdays (Sat–Wed)' },
  { value: 'الخميس',                        en: 'Thursday' },
  { value: 'الجمعة',                        en: 'Friday' },
  { value: 'عطل نهاية الأسبوع',             en: 'Weekends' },
  { value: 'مساءً فقط',                     en: 'Evenings only' },
];
const FORMAT_OPTIONS: Opt[] = [
  { value: 'حضوري في الاستوديو',          en: 'In-person at the studio' },
  { value: 'مباشر تفاعلي (Online LIVE)',  en: 'Live online (Online LIVE)' },
  { value: 'كلاهما',                      en: 'Both' },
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

export default function ApplyTrainerPage() {
  const { tr, isEn, dir } = useLang();
  const { isLight } = useTheme();
  const [form, setForm]           = useState<FormData>(INITIAL);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  usePageMeta({
    title:       { ar: 'انضم إلى فريق مدربي كاسيت', en: 'Join the Kaseet trainer team' },
    description: {
      ar: 'نبحث عن مدربين ذوي خبرة وشغف حقيقي بتطوير المواهب الصوتية والإعلامية. أخبرنا عنك وسنتواصل معك.',
      en: 'We are looking for experienced trainers with a real passion for developing voice and media talent. Tell us about yourself and we will be in touch.',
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

  const set = (k: keyof FormData, v: string) =>
    setForm(prev => ({ ...prev, [k]: v }));

  const toggle = (k: 'specializations' | 'availability', v: string) => {
    setForm(prev => ({
      ...prev,
      [k]: (prev[k] as string[]).includes(v)
        ? (prev[k] as string[]).filter(x => x !== v)
        : [...(prev[k] as string[]), v],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.email || !form.specializations.length) return;
    setLoading(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/apply/trainer', {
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

  if (submitted) {
    return (
      <div dir={dir} className="page-masar-canvas" style={{ fontFamily: F, color: OFF, minHeight: '100vh', display: 'flex', flexDirection: 'column', ...canvasBg }}>
        <Navbar />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 24px 80px' }}>
          <div style={{ textAlign: 'center', maxWidth: 520, position: 'relative', zIndex: 3 }}>
            <CheckCircle size={52} color={GOLD} style={{ marginBottom: 20 }} />
            <h1 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(26px,4vw,36px)', color: OFF, margin: '0 0 16px' }}>
              {tr('شكراً! وصل طلبك بنجاح 🎓', 'Thank you! Your application is in 🎓')}
            </h1>
            <p style={{ fontFamily: F, fontSize: 15.5, color: MUT, lineHeight: 1.85, margin: '0 0 32px' }}>
              {tr(
                'سيراجع فريقنا ملفّك ويتواصل معك خلال ٣–٥ أيام عمل لتحديد خطوات الانضمام.',
                'Our team will review your profile and contact you within 3–5 working days about the next steps.',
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

  return (
    <div dir={dir} className="page-masar-canvas" style={{ fontFamily: F, color: OFF, minHeight: '100vh', overflowX: 'hidden', ...canvasBg }}>
      <style>{`
        @media (max-width: 768px) {
          .tr-hero-grid { grid-template-columns: 1fr !important; }
          .tr-hero-vis  { display: none !important; }
          .tr-form-2col { grid-template-columns: 1fr !important; }
        }
        .tr-input:focus  { border-color: rgba(255,193,7,0.55) !important; }
        .tr-select:focus { border-color: rgba(255,193,7,0.55) !important; outline: none; }
        .tr-select option { background: #101922; color: #fff; }
        html[data-theme='light'] .tr-select option { background: #FFFFFF; color: #18202F; }
        .tr-chip-btn:hover { border-color: rgba(255,193,7,0.35) !important; }
        :focus-visible { outline: 2px solid #FFC107 !important; outline-offset: 3px !important; border-radius: 4px !important; }
      `}</style>

      <Navbar />

      {/* ── Hero ── */}
      <section className="sec sec--hero" style={{ padding: '0 0 80px' }}>

        {/* ── Foam bubble geometry (left edge) ── */}
        <div className="geo" aria-hidden="true">
          <svg viewBox="0 0 260 280" fill="none" xmlns="http://www.w3.org/2000/svg"
            style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', width: '11%', minWidth: 60, height: 'auto', opacity: 0.7 }}>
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
            <span style={{ fontFamily: F, fontSize: 12.5, color: GT }}>{tr('التسجيل كمدرب', 'Apply as a trainer')}</span>
          </nav>

          <div style={{ position: 'relative', zIndex: 3, maxWidth: 680 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: GS, border: `1px solid ${GL}`, color: GT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999, marginBottom: 20 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: GOLD, flexShrink: 0 }} /> {tr('تقديم مدرب', 'Trainer application')}
            </div>

            <h1 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(34px,5vw,58px)', lineHeight: 1.22, letterSpacing: -1.2, margin: '0 0 0', color: OFF }}>
              {tr(
                <>انضم إلى فريق{' '}<br /><span style={{ color: GT }}>مدربي كاسيت</span></>,
                <>Join the{' '}<br /><span style={{ color: GT }}>Kaseet trainer team</span></>,
              )}
            </h1>

            <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 520, marginTop: 16, lineHeight: 1.85 }}>
              {tr(
                'نبحث عن مدربين ذوي خبرة وشغف حقيقي بتطوير المواهب الصوتية والإعلامية. أخبرنا عنك وسنتواصل معك.',
                'We are looking for experienced trainers with a real passion for developing voice and media talent. Tell us about yourself and we’ll be in touch.',
              )}
            </p>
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
              <div className="tr-form-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label={tr('الاسم الكامل', 'Full name')} required>
                  <input className="tr-input" value={form.fullName} onChange={e => set('fullName', e.target.value)}
                    required placeholder={tr('اسمك الكامل', 'Your full name')} style={inputStyle} />
                </Field>
                <Field label={tr('المدينة', 'City')} required>
                  <input className="tr-input" value={form.city} onChange={e => set('city', e.target.value)}
                    required placeholder={tr('عمّان...', 'Amman...')} style={inputStyle} />
                </Field>
                <Field label={tr('رقم الهاتف (واتساب)', 'Phone number (WhatsApp)')} required>
                  <input className="tr-input" value={form.phone} onChange={e => set('phone', e.target.value)}
                    required type="tel" placeholder="+962 7X XXX XXXX"
                    style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
                <Field label={tr('البريد الإلكتروني', 'Email')} required>
                  <input className="tr-input" value={form.email} onChange={e => set('email', e.target.value)}
                    required type="email" placeholder="your@email.com"
                    style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
              </div>
            </div>

            {/* ٢ — Expertise */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(1, tr('الخبرة والتخصص', 'Experience & specialisation'), 8)}
              <p style={{ fontFamily: F, fontSize: 13, color: MUT, margin: '0 0 14px', marginInlineEnd: 40 }}>{tr('اختر مجالات تخصصك (يمكن اختيار أكثر من واحد)', 'Choose your areas of expertise (you can pick more than one)')}</p>
              <div className="tr-form-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginBottom: 16 }}>
                {SPEC_OPTIONS.map(o => {
                  const active = form.specializations.includes(o.value);
                  return (
                    <button key={o.value} type="button" onClick={() => toggle('specializations', o.value)} className="tr-chip-btn" style={{
                      fontFamily: F, fontWeight: 700, fontSize: 13, padding: '11px 12px',
                      borderRadius: 9, cursor: 'pointer', textAlign: 'start',
                      background: active ? 'rgba(255,193,7,0.12)' : 'rgb(var(--k-w) / 0.04)',
                      border: `1px solid ${active ? 'rgba(255,193,7,0.45)' : CBR}`,
                      color: active ? GT : LT, transition: 'all 0.18s',
                    }}>{label(o)}</button>
                  );
                })}
              </div>
              <div className="tr-form-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label={tr('سنوات الخبرة', 'Years of experience')} required>
                  <input className="tr-input" value={form.yearsExp} onChange={e => set('yearsExp', e.target.value)}
                    required type="number" min="1" max="40" placeholder={tr('مثال: 5', 'e.g. 5')} style={inputStyle} />
                </Field>
              </div>
              <div style={{ marginTop: 14 }}>
                <Field label={tr('أبرز أعمالك أو محطاتك المهنية', 'Your most notable work or career highlights')}>
                  <textarea className="tr-input" value={form.notableWork} onChange={e => set('notableWork', e.target.value)}
                    rows={3} placeholder={tr('محطات تلفزيونية، إذاعية، حملات إعلانية...', 'TV channels, radio stations, ad campaigns...')}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.75 }} />
                </Field>
              </div>
            </div>

            {/* ٣ — Links */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(2, tr('الروابط والملف المهني', 'Links & professional profile'))}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label={tr('رابط ملف الأعمال أو الموقع الشخصي', 'Portfolio or personal website link')}>
                  <input className="tr-input" value={form.portfolio} onChange={e => set('portfolio', e.target.value)}
                    type="url" placeholder="https://..." style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
                <Field label={tr('رابط يوتيوب / إنستغرام / لينكدإن', 'YouTube / Instagram / LinkedIn link')}>
                  <input className="tr-input" value={form.social} onChange={e => set('social', e.target.value)}
                    type="url" placeholder="https://..." style={{ ...inputStyle, direction: 'ltr' }} />
                </Field>
              </div>
            </div>

            {/* ٤ — Availability */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(3, tr('التوفر وطريقة التدريس', 'Availability & teaching format'), 8)}
              <p style={{ fontFamily: F, fontSize: 13, color: MUT, margin: '0 0 14px', marginInlineEnd: 40 }}>{tr('أوقات توفّرك للتدريس', 'When you are available to teach')}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
                {AVAIL_OPTIONS.map(o => {
                  const active = form.availability.includes(o.value);
                  return (
                    <button key={o.value} type="button" onClick={() => toggle('availability', o.value)} className="tr-chip-btn" style={{
                      fontFamily: F, fontWeight: 700, fontSize: 13, padding: '9px 16px',
                      borderRadius: 9, cursor: 'pointer',
                      background: active ? 'rgba(74,130,196,0.12)' : 'rgb(var(--k-w) / 0.04)',
                      border: `1px solid ${active ? 'rgba(74,130,196,0.45)' : CBR}`,
                      color: active ? (isLight ? '#1D4ED8' : '#93c5fd') : LT, transition: 'all 0.18s',
                    }}>{label(o)}</button>
                  );
                })}
              </div>
              <Field label={tr('طريقة التدريس المفضّلة', 'Preferred teaching format')} required>
                <div style={{ position: 'relative' }}>
                  <select className="tr-select" value={form.teachingFormat} onChange={e => set('teachingFormat', e.target.value)}
                    required style={selectStyle}>
                    <option value="">{tr('اختر...', 'Choose...')}</option>
                    {FORMAT_OPTIONS.map(o => <option key={o.value} value={o.value}>{label(o)}</option>)}
                  </select>
                  <ChevronDown size={16} color="currentColor"
                    style={{ position: 'absolute', insetInlineEnd: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'rgb(var(--k-w) / 0.40)' }} />
                </div>
              </Field>
            </div>

            {/* ٥ — Why Kaseet */}
            <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: '28px 26px' }}>
              {sectionHead(4, tr('لماذا كاسيت؟', 'Why Kaseet?'))}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label={tr('لماذا تريد الانضمام لفريق مدربي كاسيت أكاديمي؟', 'Why do you want to join the Kaseet Academy trainer team?')} required>
                  <textarea className="tr-input" value={form.whyKaseet} onChange={e => set('whyKaseet', e.target.value)}
                    required rows={4} placeholder={tr('أخبرنا عن رؤيتك ودوافعك...', 'Tell us about your vision and motivation...')}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.75 }} />
                </Field>
                <Field label={tr('ملاحظات إضافية (اختياري)', 'Additional notes (optional)')}>
                  <textarea className="tr-input" value={form.notes} onChange={e => set('notes', e.target.value)}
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
              {loading ? tr('جاري الإرسال...', 'Sending...') : tr('إرسال طلب الانضمام 🎓', 'Submit application 🎓')}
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
