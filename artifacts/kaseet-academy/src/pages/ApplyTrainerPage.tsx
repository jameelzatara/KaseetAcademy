/**
 * /apply/trainer — practitioners apply to teach at Kaseet.
 * Sends to POST /api/apply/trainer (emailed to the team).
 */
import { useState } from 'react';
import { GraduationCap, Users, Building2, Wand2, Link2 } from 'lucide-react';
import trainerPhoto from '@assets/optimized/trainer-rana-studio.webp';
import SiteFooter from '@/components/SiteFooter';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Hero, Cards, Steps, Group, Field, Chips, Aside, SubmitBar, Done, postApplication, useForm, focusFirstError,
  EMAIL_RE, type Opt,
} from './apply/ApplyKit';

const SPECS: Opt[] = [
  { value: 'التعليق الصوتي', en: 'Voice-over' },
  { value: 'التمثيل الصوتي والدبلجة', en: 'Voice acting & dubbing' },
  { value: 'الإعلام والتقديم التلفزيوني', en: 'Media & TV presenting' },
  { value: 'الإلقاء والأداء الصوتي', en: 'Delivery & vocal performance' },
  { value: 'اللغة العربية والنطق', en: 'Arabic language & pronunciation' },
  { value: 'البودكاست والمحتوى الرقمي', en: 'Podcasting & digital content' },
  { value: 'هندسة الصوت والمونتاج', en: 'Sound engineering & editing' },
  { value: 'أخرى', en: 'Other' },
];
const YEARS: Opt[] = [
  { value: '2–4 سنوات', en: '2–4 years' },
  { value: '5–9 سنوات', en: '5–9 years' },
  { value: '10 سنوات فأكثر', en: '10+ years' },
];
const FORMAT: Opt[] = [
  { value: 'حضوري في الاستوديو', en: 'In person at the studio' },
  { value: 'مباشر عن بُعد', en: 'Live remote' },
  { value: 'كلاهما', en: 'Both' },
];
const AVAIL: Opt[] = [
  { value: 'صباحاً', en: 'Mornings' },
  { value: 'مساءً', en: 'Evenings' },
  { value: 'أيام الأسبوع', en: 'Weekdays' },
  { value: 'نهاية الأسبوع', en: 'Weekends' },
];
const TAUGHT: Opt[] = [
  { value: 'نعم، درّبت مجموعات', en: 'Yes, I have taught groups' },
  { value: 'ورش أو جلسات فردية', en: 'Workshops or one-to-one only' },
  { value: 'لا، ستكون أول مرة', en: 'No, it would be my first time' },
];

const INITIAL = {
  fullName: '', phone: '', email: '', city: '',
  specializations: [] as string[], yearsExp: '', taught: '', notableWork: '', portfolio: '', social: '',
  teachingFormat: '', availability: [] as string[], whyKaseet: '', notes: '',
};

export default function ApplyTrainerPage() {
  const { tr, isEn } = useLang();
  usePageMeta({
    title: { ar: 'درّب مع كاسيت', en: 'Teach with Kaseet' },
    description: {
      ar: 'إن كنت محترفاً في التعليق الصوتي أو الإعلام أو الإلقاء، شارك خبرتك ودرّب الجيل القادم من الأصوات في كاسيت أكاديمي.',
      en: 'If you are a professional in voice-over, media or delivery, share your experience and train the next generation of voices at Kaseet Academy.',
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
    if (!v.specializations.length) e.specializations = tr('اختر تخصصاً واحداً على الأقل', 'Choose at least one');
    if (!v.yearsExp) e.yearsExp = tr('اختر سنوات خبرتك', 'Choose your years of experience');
    if (!v.teachingFormat) e.teachingFormat = tr('اختر طريقة التدريب', 'Choose a format');
    if (v.whyKaseet.trim().length < 20) e.whyKaseet = tr('اكتب سطرين على الأقل', 'Write at least a couple of lines');
    setErrs(e as any);
    return Object.keys(e);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    const bad = validate();
    if (bad.length) { focusFirstError(bad.map(k => `tr-${k}`)); return; }
    setBusy(true);
    const err = await postApplication('/api/apply/trainer', v, isEn);
    setBusy(false);
    if (err) { setError(err); return; }
    setDone(true);
    window.scrollTo({ top: document.getElementById('apply-form')!.offsetTop - 90, behavior: 'smooth' });
  };

  return (
    <div className="ap">
      <Hero
        crumb={tr('درّب مع كاسيت', 'Teach with Kaseet')}
        kicker={tr('انضم لفريق المدرّبين', 'Join our trainers')}
        title={tr(<>خبرتك تصنع <em>الصوت القادم</em></>, <>Your experience shapes <em>the next voice</em></>)}
        lead={tr('نبحث عن محترفين يعملون فعلاً في التعليق الصوتي والإعلام والإلقاء، ويحبّون نقل ما يعرفونه. أنت تجلب الخبرة، ونحن نوفّر الاستوديو والطلاب والتنظيم.',
                 'We are looking for working professionals in voice-over, media and delivery who love passing on what they know. You bring the experience; we provide the studio, the students and the organising.')}
        photo={trainerPhoto}
        photoAlt={tr('المدرّبة رنا العزام في استوديو كاسيت', 'Trainer Rana Al-Azzam in the Kaseet studio')}
        photoTag={tr('من مدرّبي كاسيت', 'A Kaseet trainer')}
        capIcon={<GraduationCap size={20} />}
        capTitle={tr('رنا العزام', 'Rana Al-Azzam')}
        capSub={tr('مدرّبة التعليق الصوتي في كاسيت', 'Voice-over trainer at Kaseet')}
        facts={[
          { b: '+5,000', s: tr('طالب درّبناهم', 'students trained') },
          { b: '+700', s: tr('دفعة تدريبية', 'cohorts') },
          { b: tr('في عمّان ومباشرةً عن بُعد', 'In person & live remote'), s: tr('تختار ما يناسبك', 'you choose') },
        ]}
      />

      <Cards
        title={tr('ماذا يعني أن تدرّب مع كاسيت؟', 'What teaching with Kaseet looks like')}
        sub={tr('تركيزك على التدريب، والباقي علينا.', 'You focus on teaching; we handle the rest.')}
        items={[
          { icon: <Users size={20} />, h: tr('طلاب جاهزون', 'Students ready to learn'), p: tr('نسوّق للدورة ونسجّل الطلاب ونتابع الدفعات، فتصلك مجموعة جاهزة.', 'We market the course, enrol the students and handle payments, so you meet a ready group.') },
          { icon: <Building2 size={20} />, h: tr('استوديو مجهّز', 'A fully equipped studio'), p: tr('كابينة تسجيل وميكروفونات ومهندس صوت في عمّان، ومنصّة للبث المباشر عن بُعد.', 'A recording booth, microphones and a sound engineer in Amman, plus a platform for live remote classes.') },
          { icon: <Wand2 size={20} />, h: tr('منهج نبنيه معاً', 'A curriculum we build together'), p: tr('نساعدك في تحويل خبرتك إلى محاور وتمارين ومشاريع تخرّج واضحة.', 'We help turn your experience into clear sessions, exercises and graduation projects.') },
        ]}
      />

      <Steps
        title={tr('كيف يسير الطلب؟', 'How it works')}
        items={[
          { h: tr('أرسل طلبك', 'Send your application'), p: tr('خبرتك وتخصصك ورابط لأعمالك.', 'Your experience, specialty and a link to your work.') },
          { h: tr('جلسة تعارف', 'An introductory call'), p: tr('نتواصل خلال أسبوع لجلسة قصيرة نتعرّف فيها على أسلوبك.', 'We get in touch within a week for a short call about how you teach.') },
          { h: tr('جلسة تجريبية ثم الإطلاق', 'A trial session, then launch'), p: tr('تقدّم جلسة تجريبية، ثم نخطّط معاً لأول دفعة.', 'You give a trial session, then we plan your first cohort together.') },
        ]}
      />

      <section className="ap-sec" id="apply-form" style={{ paddingTop: 0, scrollMarginTop: 90 }}>
        <div className="ap-wrap">
          {done ? (
            <Done
              title={tr('وصلنا طلبك، شكراً لك!', 'Application received, thank you!')}
              text={tr('سيراجع فريقنا خبرتك وأعمالك، ونتواصل معك خلال أسبوع لترتيب جلسة تعارف.', 'Our team will review your experience and work, and contact you within a week to arrange an introductory call.')}
            />
          ) : (
            <>
              <h2 className="ap-sec-h">{tr('نموذج التقديم', 'Application form')}</h2>
              <p className="ap-sec-sub">{tr('الحقول المعلَّمة بـ * مطلوبة.', 'Fields marked * are required.')}</p>
              <div className="ap-form-grid">
                <form className="ap-form" onSubmit={submit} noValidate>
                  <Group n={1} title={tr('معلوماتك', 'About you')}>
                    <div className="ap-row">
                      <Field id="tr-fullName" label={tr('الاسم الكامل', 'Full name')} required error={errs.fullName}>
                        <input id="tr-fullName" className="ap-in" autoComplete="name" value={v.fullName} onChange={e => set('fullName', e.target.value)} aria-invalid={!!errs.fullName} />
                      </Field>
                      <Field id="tr-city" label={tr('المدينة والدولة', 'City and country')} required error={errs.city}>
                        <input id="tr-city" className="ap-in" placeholder={tr('عمّان، الأردن', 'Amman, Jordan')} value={v.city} onChange={e => set('city', e.target.value)} aria-invalid={!!errs.city} />
                      </Field>
                    </div>
                    <div className="ap-row">
                      <Field id="tr-phone" label={tr('رقم واتساب', 'WhatsApp number')} required error={errs.phone}>
                        <input id="tr-phone" className="ap-in ltr" type="tel" inputMode="tel" autoComplete="tel" placeholder="+962 7X XXX XXXX" value={v.phone} onChange={e => set('phone', e.target.value)} aria-invalid={!!errs.phone} />
                      </Field>
                      <Field id="tr-email" label={tr('البريد الإلكتروني', 'Email')} required error={errs.email}>
                        <input id="tr-email" className="ap-in ltr" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={v.email} onChange={e => set('email', e.target.value)} aria-invalid={!!errs.email} />
                      </Field>
                    </div>
                  </Group>

                  <Group n={2} title={tr('خبرتك', 'Your experience')}>
                    <Field id="tr-specializations" label={tr('ما الذي تريد أن تدرّبه؟', 'What would you teach?')} required error={errs.specializations} hint={tr('اختر كل ما ينطبق', 'Choose all that apply')}>
                      <div id="tr-specializations"><Chips multi label={tr('التخصصات', 'Specialties')} options={SPECS} value={v.specializations} onChange={x => set('specializations', x)} invalid={!!errs.specializations} /></div>
                    </Field>
                    <Field id="tr-yearsExp" label={tr('سنوات خبرتك المهنية', 'Years of professional experience')} required error={errs.yearsExp}>
                      <div id="tr-yearsExp"><Chips label={tr('سنوات الخبرة', 'Years of experience')} options={YEARS} value={v.yearsExp} onChange={x => set('yearsExp', x)} invalid={!!errs.yearsExp} /></div>
                    </Field>
                    <Field id="tr-taught" label={tr('هل درّبت من قبل؟', 'Have you taught before?')}>
                      <div id="tr-taught"><Chips label={tr('خبرة التدريب', 'Teaching experience')} options={TAUGHT} value={v.taught} onChange={x => set('taught', x)} /></div>
                    </Field>
                    <Field id="tr-notableWork" label={tr('أبرز أعمالك', 'Your best-known work')}>
                      <textarea id="tr-notableWork" className="ap-in" rows={3} placeholder={tr('قنوات أو شركات عملت معها، برامج، حملات، كتب صوتية…', 'Channels or companies you worked with, shows, campaigns, audiobooks…')} value={v.notableWork} onChange={e => set('notableWork', e.target.value)} />
                    </Field>
                    <div className="ap-row">
                      <Field id="tr-portfolio" label={tr('رابط أعمالك', 'Link to your work')} hint={tr('ديمو، قناة، أو ملف أعمال', 'A demo, channel or portfolio')}>
                        <div style={{ position: 'relative' }}>
                          <input id="tr-portfolio" className="ap-in ltr" type="url" inputMode="url" placeholder="https://" value={v.portfolio} onChange={e => set('portfolio', e.target.value)} style={{ paddingInlineStart: 40 }} />
                          <Link2 size={17} style={{ position: 'absolute', insetInlineStart: 14, top: 16, color: 'var(--k-mut)', pointerEvents: 'none' }} />
                        </div>
                      </Field>
                      <Field id="tr-social" label={tr('لينكدإن أو إنستغرام', 'LinkedIn or Instagram')}>
                        <input id="tr-social" className="ap-in ltr" placeholder="@" value={v.social} onChange={e => set('social', e.target.value)} />
                      </Field>
                    </div>
                  </Group>

                  <Group n={3} title={tr('التدريب', 'Teaching')}>
                    <Field id="tr-teachingFormat" label={tr('طريقة التدريب المفضّلة', 'Preferred format')} required error={errs.teachingFormat}>
                      <div id="tr-teachingFormat"><Chips label={tr('طريقة التدريب', 'Format')} options={FORMAT} value={v.teachingFormat} onChange={x => set('teachingFormat', x)} invalid={!!errs.teachingFormat} /></div>
                    </Field>
                    <Field id="tr-availability" label={tr('متى تكون متاحاً؟', 'When are you available?')} hint={tr('اختر كل ما ينطبق', 'Choose all that apply')}>
                      <div id="tr-availability"><Chips multi label={tr('أوقات التوفر', 'Availability')} options={AVAIL} value={v.availability} onChange={x => set('availability', x)} /></div>
                    </Field>
                    <Field id="tr-whyKaseet" label={tr('ماذا ستضيف لطلاب كاسيت؟', 'What would you bring to Kaseet students?')} required error={errs.whyKaseet}>
                      <textarea id="tr-whyKaseet" className="ap-in" rows={4} placeholder={tr('فكرة دورة، أسلوبك في التدريب، وما الذي سيخرج به الطالب.', 'A course idea, how you teach, and what students would walk away with.')} value={v.whyKaseet} onChange={e => set('whyKaseet', e.target.value)} aria-invalid={!!errs.whyKaseet} />
                    </Field>
                    <Field id="tr-notes" label={tr('ملاحظات أخرى', 'Anything else')}>
                      <textarea id="tr-notes" className="ap-in" rows={3} value={v.notes} onChange={e => set('notes', e.target.value)} />
                    </Field>
                  </Group>

                  <SubmitBar busy={busy} error={error} consent={consent} setConsent={setConsent} label={tr('أرسل طلبي', 'Send my application')} />
                </form>

                <Aside
                  title={tr('من نبحث عنه', 'Who we are looking for')}
                  tips={[
                    tr('يعمل حالياً في المجال، وليس من درسه فقط.', 'Someone working in the field today, not only someone who studied it.'),
                    tr('عنده أعمال يمكن سماعها أو مشاهدتها.', 'Has work we can hear or watch.'),
                    tr('صبور ويحب التدريب العملي أكثر من المحاضرات.', 'Patient, and prefers hands-on practice to lectures.'),
                    tr('يلتزم بمواعيد الدفعة من أولها لآخرها.', 'Commits to the cohort schedule from start to finish.'),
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
