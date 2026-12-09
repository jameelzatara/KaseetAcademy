/**
 * /apply/voice-talent — voices apply to join Kaseet's talent roster and be put forward for paid work.
 * Sends to POST /api/apply/voice-talent (emailed to the team).
 */
import { useState } from 'react';
import { Mic2, Briefcase, Headphones, Sparkles, Link2 } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Hero, Cards, Steps, Group, Field, Chips, Aside, SubmitBar, Done, postApplication, useForm, focusFirstError,
  EMAIL_RE, URL_RE, type Opt,
} from './apply/ApplyKit';

const GENDER: Opt[] = [
  { value: 'صوت رجالي', en: 'Male voice' },
  { value: 'صوت نسائي', en: 'Female voice' },
];
const AGE: Opt[] = [
  { value: 'أقل من 18', en: 'Under 18' },
  { value: '18–24', en: '18–24' },
  { value: '25–34', en: '25–34' },
  { value: '35–44', en: '35–44' },
  { value: '45+', en: '45+' },
];
const DIALECTS: Opt[] = [
  { value: 'الفصحى', en: 'Modern Standard Arabic' },
  { value: 'أردنية / فلسطينية', en: 'Jordanian / Palestinian' },
  { value: 'سورية / لبنانية', en: 'Syrian / Lebanese' },
  { value: 'خليجية', en: 'Gulf' },
  { value: 'مصرية', en: 'Egyptian' },
  { value: 'عراقية', en: 'Iraqi' },
  { value: 'مغاربية', en: 'Maghrebi' },
  { value: 'الإنجليزية', en: 'English' },
  { value: 'الفرنسية', en: 'French' },
];
const WORK: Opt[] = [
  { value: 'إعلانات', en: 'Commercials' },
  { value: 'وثائقي', en: 'Documentary' },
  { value: 'كتب صوتية', en: 'Audiobooks' },
  { value: 'دبلجة ورسوم متحركة', en: 'Dubbing & animation' },
  { value: 'محتوى تعليمي', en: 'E-learning' },
  { value: 'رد آلي (IVR)', en: 'IVR / phone systems' },
  { value: 'ألعاب فيديو', en: 'Video games' },
  { value: 'بودكاست وتقديم', en: 'Podcast & hosting' },
];
const EXPERIENCE: Opt[] = [
  { value: 'خرّيج كاسيت', en: 'Kaseet graduate' },
  { value: 'هاوٍ وسجّلت أعمالاً بسيطة', en: 'Hobbyist with a few recordings' },
  { value: 'محترف وعندي أعمال مدفوعة', en: 'Professional with paid work' },
];
const STUDIO: Opt[] = [
  { value: 'استوديو منزلي احترافي', en: 'Professional home studio' },
  { value: 'ميكروفون وإعداد بسيط', en: 'Microphone and a basic setup' },
  { value: 'لا يوجد، أسجّل في استوديو', en: 'None, I record at a studio' },
];
const HOW: Opt[] = [
  { value: 'إنستغرام', en: 'Instagram' }, { value: 'تيك توك', en: 'TikTok' }, { value: 'يوتيوب', en: 'YouTube' },
  { value: 'بحث Google', en: 'Google search' }, { value: 'توصية شخص', en: 'A recommendation' }, { value: 'أخرى', en: 'Other' },
];

const INITIAL = {
  fullName: '', phone: '', email: '', city: '',
  gender: '', age: '', dialects: [] as string[],
  experience: '', workTypes: [] as string[], studio: '', sampleLink: '',
  howFound: '', notes: '',
};

export default function ApplyVoiceTalentPage() {
  const { tr, isEn } = useLang();
  usePageMeta({
    title: { ar: 'انضم لبنك أصوات كاسيت', en: 'Join the Kaseet voice roster' },
    description: {
      ar: 'قدّم صوتك لينضم إلى بنك أصوات كاسيت، ونرشّحك لمشاريع تعليق صوتي مدفوعة: إعلانات، وثائقي، كتب صوتية، ودبلجة.',
      en: "Apply to join Kaseet's voice roster and be put forward for paid voice-over work: commercials, documentary, audiobooks and dubbing.",
    },
  });

  const { v, set, errs, setErrs } = useForm(INITIAL);
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    const req = tr('هذا الحقل مطلوب', 'This field is required');
    if (v.fullName.trim().length < 2) e.fullName = req;
    if (v.phone.replace(/\D/g, '').length < 7) e.phone = tr('اكتب رقم واتساب صحيحاً', 'Enter a valid WhatsApp number');
    if (!EMAIL_RE.test(v.email.trim())) e.email = tr('اكتب بريداً إلكترونياً صحيحاً', 'Enter a valid email');
    if (!v.city.trim()) e.city = req;
    if (!v.gender) e.gender = tr('اختر نوع الصوت', 'Choose one');
    if (!v.dialects.length) e.dialects = tr('اختر لغة أو لهجة واحدة على الأقل', 'Choose at least one');
    if (!v.experience) e.experience = tr('اختر مستوى خبرتك', 'Choose your level');
    if (!URL_RE.test(v.sampleLink.trim())) e.sampleLink = tr('أضف رابطاً لعيّنة صوتك', 'Add a link to your voice sample');
    setErrs(e as any);
    return Object.keys(e);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    const bad = validate();
    if (bad.length) { focusFirstError(bad.map(k => `vt-${k}`)); return; }
    setBusy(true);
    const err = await postApplication('/api/apply/voice-talent', v, isEn);
    setBusy(false);
    if (err) { setError(err); return; }
    setDone(true);
    window.scrollTo({ top: document.getElementById('apply-form')!.offsetTop - 90, behavior: 'smooth' });
  };

  return (
    <div className="ap">
      <Hero
        crumb={tr('انضم لبنك الأصوات', 'Join the voice roster')}
        kicker={tr('بنك أصوات كاسيت', 'Kaseet voice roster')}
        title={tr(<>صوتك يستحق <em>أن يُسمَع</em></>, <>Your voice deserves <em>to be heard</em></>)}
        lead={tr('تصلنا طلبات تعليق صوتي من شركات ومنتجين ووكالات. قدّم صوتك، وإذا ناسب مشروعاً نرشّحك له ونتواصل معك مباشرة.',
                 'Companies, producers and agencies come to us for voice-over. Send us your voice, and when it fits a project we put you forward and get in touch.')}
        photo="/apply-voice-talent.jpg"
        photoAlt={tr('مؤدّية صوتية أمام الميكروفون في استوديو كاسيت', 'A voice artist at the microphone in the Kaseet studio')}
        photoTag={tr('استوديو كاسيت · عمّان', 'Kaseet Studio · Amman')}
        capIcon={<Mic2 size={20} />}
        capTitle={tr('مفتوح لكل الأصوات', 'Open to every voice')}
        capSub={tr('خرّيجين ومحترفين، من كل اللهجات', 'Graduates and pros, every dialect')}
        facts={[
          { b: tr('مجاني', 'Free'), s: tr('التقديم والانضمام', 'to apply and join') },
          { b: tr('٢–٣ أيام', '2–3 days'), s: tr('نراجع طلبك ونرد', 'to review and reply') },
          { b: '+9', s: tr('لغات ولهجات', 'languages & dialects') },
        ]}
      />

      <Cards
        title={tr('لماذا تنضم إلى بنك أصوات كاسيت؟', 'Why join the Kaseet voice roster?')}
        sub={tr('نربط الأصوات المناسبة بالمشاريع المناسبة، ونبقى معك من أول عيّنة إلى التسليم.', 'We match the right voices with the right projects and stay with you from the first sample to delivery.')}
        items={[
          { icon: <Briefcase size={20} />, h: tr('مشاريع مدفوعة', 'Paid projects'), p: tr('نرشّحك لإعلانات ووثائقيات وكتب صوتية ودبلجة حسب صوتك ولهجتك.', 'We put you forward for commercials, documentaries, audiobooks and dubbing that suit your voice.') },
          { icon: <Headphones size={20} />, h: tr('استوديو ومهندس صوت', 'Studio and engineer'), p: tr('تسجّل مشاريعك في استوديو كاسيت مع مهندس صوت عند الحاجة.', 'Record your projects at the Kaseet studio with a sound engineer when needed.') },
          { icon: <Sparkles size={20} />, h: tr('ملاحظات من مدرّبين', 'Feedback from trainers'), p: tr('نخبرك بصراحة كيف يبدو صوتك وما الذي يحتاج تطويراً قبل أول مشروع.', 'We tell you honestly how your voice comes across and what to work on before your first project.') },
        ]}
      />

      <Steps
        title={tr('كيف يسير الطلب؟', 'How it works')}
        items={[
          { h: tr('أرسل طلبك وعيّنتك', 'Send your application and sample'), p: tr('٣ دقائق: بياناتك، لهجاتك، ورابط لتسجيل بصوتك.', 'Three minutes: your details, dialects and a link to a recording.') },
          { h: tr('نستمع ونقيّم', 'We listen'), p: tr('يستمع فريقنا للعيّنة خلال ٢–٣ أيام عمل، وقد نطلب عيّنة قصيرة إضافية.', 'Our team listens within 2–3 working days and may ask for a short extra sample.') },
          { h: tr('تنضم وتُرشَّح', 'You join the roster'), p: tr('عند القبول نضيفك لبنك الأصوات ونتواصل معك حين يناسبك مشروع.', 'Once accepted you join the roster and we contact you when a project fits.') },
        ]}
      />

      <section className="ap-sec" id="apply-form" style={{ paddingTop: 0, scrollMarginTop: 90 }}>
        <div className="ap-wrap">
          {done ? (
            <Done
              title={tr('وصلنا طلبك، شكراً لك!', 'Application received, thank you!')}
              text={tr('سنستمع إلى عيّنتك ونرد عليك خلال ٢–٣ أيام عمل على واتساب أو البريد الإلكتروني.', "We'll listen to your sample and reply within 2–3 working days by WhatsApp or email.")}
            />
          ) : (
            <>
              <h2 className="ap-sec-h">{tr('نموذج التقديم', 'Application form')}</h2>
              <p className="ap-sec-sub">{tr('الحقول المعلَّمة بـ * مطلوبة.', 'Fields marked * are required.')}</p>
              <div className="ap-form-grid">
                <form className="ap-form" onSubmit={submit} noValidate>
                  <Group n={1} title={tr('معلوماتك', 'About you')}>
                    <div className="ap-row">
                      <Field id="vt-fullName" label={tr('الاسم الكامل', 'Full name')} required error={errs.fullName}>
                        <input id="vt-fullName" className="ap-in" autoComplete="name" value={v.fullName} onChange={e => set('fullName', e.target.value)} aria-invalid={!!errs.fullName} />
                      </Field>
                      <Field id="vt-city" label={tr('المدينة والدولة', 'City and country')} required error={errs.city}>
                        <input id="vt-city" className="ap-in" placeholder={tr('عمّان، الأردن', 'Amman, Jordan')} value={v.city} onChange={e => set('city', e.target.value)} aria-invalid={!!errs.city} />
                      </Field>
                    </div>
                    <div className="ap-row">
                      <Field id="vt-phone" label={tr('رقم واتساب', 'WhatsApp number')} required error={errs.phone}>
                        <input id="vt-phone" className="ap-in ltr" type="tel" inputMode="tel" autoComplete="tel" placeholder="+962 7X XXX XXXX" value={v.phone} onChange={e => set('phone', e.target.value)} aria-invalid={!!errs.phone} />
                      </Field>
                      <Field id="vt-email" label={tr('البريد الإلكتروني', 'Email')} required error={errs.email}>
                        <input id="vt-email" className="ap-in ltr" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={v.email} onChange={e => set('email', e.target.value)} aria-invalid={!!errs.email} />
                      </Field>
                    </div>
                  </Group>

                  <Group n={2} title={tr('صوتك', 'Your voice')} sub={tr('يساعدنا هذا على ترشيحك للمشروع المناسب', 'This helps us match you to the right project')}>
                    <Field id="vt-gender" label={tr('نوع الصوت', 'Voice')} required error={errs.gender}>
                      <div id="vt-gender"><Chips label={tr('نوع الصوت', 'Voice')} options={GENDER} value={v.gender} onChange={x => set('gender', x)} invalid={!!errs.gender} /></div>
                    </Field>
                    <Field id="vt-age" label={tr('الفئة العمرية', 'Age range')}>
                      <div id="vt-age"><Chips label={tr('الفئة العمرية', 'Age range')} options={AGE} value={v.age} onChange={x => set('age', x)} /></div>
                    </Field>
                    <Field id="vt-dialects" label={tr('اللغات واللهجات التي تؤدّي بها', 'Languages and dialects you perform in')} required error={errs.dialects} hint={tr('اختر كل ما ينطبق', 'Choose all that apply')}>
                      <div id="vt-dialects"><Chips multi label={tr('اللغات واللهجات', 'Languages and dialects')} options={DIALECTS} value={v.dialects} onChange={x => set('dialects', x)} invalid={!!errs.dialects} /></div>
                    </Field>
                  </Group>

                  <Group n={3} title={tr('خبرتك وعيّنتك', 'Experience and sample')}>
                    <Field id="vt-experience" label={tr('مستوى خبرتك', 'Your experience')} required error={errs.experience}>
                      <div id="vt-experience"><Chips label={tr('مستوى خبرتك', 'Your experience')} options={EXPERIENCE} value={v.experience} onChange={x => set('experience', x)} invalid={!!errs.experience} /></div>
                    </Field>
                    <Field id="vt-workTypes" label={tr('أنواع الأعمال التي تناسبك', 'Work that suits you')} hint={tr('اختياري، اختر كل ما ينطبق', 'Optional, choose all that apply')}>
                      <div id="vt-workTypes"><Chips multi label={tr('أنواع الأعمال', 'Work types')} options={WORK} value={v.workTypes} onChange={x => set('workTypes', x)} /></div>
                    </Field>
                    <Field id="vt-studio" label={tr('مكان التسجيل', 'Where you record')}>
                      <div id="vt-studio"><Chips label={tr('مكان التسجيل', 'Where you record')} options={STUDIO} value={v.studio} onChange={x => set('studio', x)} /></div>
                    </Field>
                    <Field id="vt-sampleLink" label={tr('رابط عيّنة صوتك', 'Link to your voice sample')} required error={errs.sampleLink}
                      hint={tr('ديمو، أو ملف على Google Drive، أو SoundCloud، أو حساب فيه أعمالك. ٣٠–٦٠ ثانية تكفي.', 'A demo, a Google Drive file, SoundCloud, or an account with your work. 30–60 seconds is enough.')}>
                      <div style={{ position: 'relative' }}>
                        <input id="vt-sampleLink" className="ap-in ltr" type="url" inputMode="url" placeholder="https://" value={v.sampleLink} onChange={e => set('sampleLink', e.target.value)} aria-invalid={!!errs.sampleLink} style={{ paddingInlineStart: 40 }} />
                        <Link2 size={17} style={{ position: 'absolute', insetInlineStart: 14, top: 16, color: 'var(--k-mut)', pointerEvents: 'none' }} />
                      </div>
                    </Field>
                  </Group>

                  <Group n={4} title={tr('أخيراً', 'Finally')}>
                    <Field id="vt-howFound" label={tr('كيف عرفت عن كاسيت؟', 'How did you hear about Kaseet?')}>
                      <div id="vt-howFound"><Chips label={tr('كيف عرفت عن كاسيت', 'How did you hear about Kaseet')} options={HOW} value={v.howFound} onChange={x => set('howFound', x)} /></div>
                    </Field>
                    <Field id="vt-notes" label={tr('أي شيء تحب أن نعرفه؟', 'Anything else we should know?')}>
                      <textarea id="vt-notes" className="ap-in" rows={4} placeholder={tr('أعمال سابقة، أصوات شخصيات تجيدها، أوقات تفرّغك…', 'Previous work, character voices you do well, when you are free…')} value={v.notes} onChange={e => set('notes', e.target.value)} />
                    </Field>
                  </Group>

                  <SubmitBar busy={busy} error={error} consent={consent} setConsent={setConsent} label={tr('أرسل طلبي', 'Send my application')} />
                </form>

                <Aside
                  title={tr('قبل أن ترسل', 'Before you send')}
                  tips={[
                    tr('سجّل العيّنة في مكان هادئ وبصوتك الطبيعي.', 'Record your sample somewhere quiet, in your natural voice.'),
                    tr('تأكد أن الرابط يفتح لأي شخص بدون طلب إذن.', 'Make sure the link opens for anyone without asking for access.'),
                    tr('عيّنة قصيرة متقنة أفضل من ملف طويل.', 'A short polished sample beats a long file.'),
                    tr('لا تعرف من أين تبدأ؟ جرّب «سمّعنا صوتك» أولاً.', 'Not sure where to start? Try “Test your voice” first.'),
                  ]}
                />
              </div>
            </>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
