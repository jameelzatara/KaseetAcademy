/**
 * /private-training — one-to-one training in any Kaseet course, with the trainer the
 * student picks, at times arranged with the team. Booking happens on WhatsApp:
 * in-person goes to Aya, live remote to Yaqout, with the choices pre-filled.
 */
import { useState } from 'react';
import { Link } from 'wouter';
import SiteFooter from '@/components/SiteFooter';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';
import { TRAINERS } from '@/data/trainers';
import './private-training.css';

import coverAdvanced from '@assets/optimized/voiceover-advanced-cover-1080.webp';
import coverPresenter from '@assets/optimized/presenter-cover-900.webp';
import coverArabic from '@assets/optimized/arabic-language-cover-900.webp';
import yasar from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import rana from '@assets/optimized/auto/trainer-rana-azzam_1785428982698.webp';
import omar from '@assets/trainer-omar_1785428945248.jpg';
import ayaImg from '@assets/optimized/auto/اية_القماز_1786367975413.webp';
import yaqoutImg from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1786367971950.webp';

type Mode = 'onsite' | 'live';

const WA = { onsite: '962790234483', live: '962771052222' } as const;
const PHOTOS: Record<string, string> = { 'yasar-abdo': yasar, 'rana-azzam': rana, 'omar-darabkeh': omar };

const COURSES = [
  { slug: 'voiceover', ar: 'أساسيات التعليق والأداء الصوتي', en: 'Voice-over & Voice Performance Fundamentals', img: '/img/courses/voiceover-featured-1100.webp' },
  { slug: 'voiceover-advanced', ar: 'التعليق الصوتي · المسار المتقدّم', en: 'Voice-over · Advanced Track', img: coverAdvanced },
  { slug: 'presenter', ar: 'المذيع المحترف ومهارات الإعلام الرقمي', en: 'Professional Presenter & Digital Media Skills', img: coverPresenter },
  { slug: 'arabic-language', ar: 'تمكين اللغة العربية وفنون التحرير', en: 'Arabic Language Mastery & Editing', img: coverArabic },
];

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
);
const WhatsApp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3z" /></svg>
);

export default function PrivateTrainingPage() {
  const { tr, isEn } = useLang();
  const [mode, setMode] = useState<Mode>('onsite');
  const [course, setCourse] = useState<string | null>(null);
  const [trainer, setTrainer] = useState<string | null>(null);

  usePageMeta({
    title: tr('تدريب خاص — مدرّب لك وحدك', 'Private Training — A Trainer Just for You'),
    description: tr(
      'تدريب خاص واحد لواحد في أي دورة من دورات كاسيت أكاديمي، مع المدرّب الذي تختاره وفي المواعيد التي تناسبك. حضوري في عمّان أو مباشر عن بُعد.',
      'One-to-one private training in any Kaseet Academy course, with the trainer you choose, at times that suit you. In person in Amman or live remote.',
    ),
  });

  const courseObj = COURSES.find((c) => c.slug === course);
  const trainerObj = TRAINERS.find((t) => t.slug === trainer);
  const modeName = mode === 'onsite' ? tr('حضوري في عمّان', 'in person in Amman') : tr('مباشر عن بُعد', 'live remote');
  const message = tr(
    `مرحباً، أودّ معرفة سعر التدريب الخاص والمواعيد المتاحة (${modeName}).\nالدورة: ${courseObj ? courseObj.ar : 'لم أحدّد بعد'}\nالمدرّب: ${trainerObj ? trainerObj.name : 'لم أحدّد بعد'}`,
    `Hello, I'd like the price and available times for private training (${modeName}).\nCourse: ${courseObj ? courseObj.en : 'not decided yet'}\nTrainer: ${trainerObj ? trainerObj.nameEn : 'not decided yet'}`,
  );
  const waHref = `https://wa.me/${WA[mode]}?text=${encodeURIComponent(message)}`;
  const advisor = mode === 'onsite'
    ? { name: tr('آية القماز', 'Aya Al-Qammaz'), img: ayaImg }
    : { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), img: yaqoutImg };

  const pickMode = (m: Mode) => setMode(m);

  const faq = [
    {
      q: tr('ما الفرق بين التدريب الخاص والدورة الجماعية؟', 'How is private training different from a group course?'),
      a: tr('المنهج نفسه، لكن الوقت كلّه لك: المدرّب يسمعك أنت وحدك، ويمشي بسرعتك، ويركّز على ما يحتاجه صوتك. وأنت من يحدّد المواعيد.', 'Same curriculum, but all the time is yours: the trainer listens to you alone, moves at your pace and focuses on what your voice needs. And you set the times.'),
    },
    {
      q: tr('كم سعر التدريب الخاص؟', 'How much is private training?'),
      a: tr('يختلف حسب الدورة وعدد الساعات وطريقة التدريب. أرسل لنا اختيارك على واتساب، ونرسل لك السعر والمواعيد المتاحة.', 'It depends on the course, the number of hours and the format. Send us your choice on WhatsApp and we will send you the price and available times.'),
    },
    {
      q: tr('هل أستطيع تغيير موعد جلسة؟', 'Can I move a session?'),
      a: tr('نعم. تنسّق مع فريقنا ونرتّب لك موعداً آخر يناسبك ويناسب المدرّب.', 'Yes. Let our team know and we arrange another time that suits you and the trainer.'),
    },
    {
      q: tr('هل أحصل على شهادة؟', 'Do I get a certificate?'),
      a: tr('نعم، شهادة معتمدة من وجيز، تماماً كما في الدورات الجماعية.', 'Yes, a Wajeez-accredited certificate, just like the group courses.'),
    },
    {
      q: tr('هل التدريب عن بُعد مسجّل؟', 'Is the remote training recorded videos?'),
      a: tr('لا. كل جلسة مباشرة مع مدرّبك: تتكلّم، يسمعك، ويصحّح لك في اللحظة نفسها.', 'No. Every session is live with your trainer: you speak, they listen and correct you in the moment.'),
    },
  ];

  return (
    <div className="pt" dir={isEn ? 'ltr' : 'rtl'}>
      {/* ── Hero ── */}
      <section className="pt-hero">
        <img className="pt-hero-img" src="/img/courses/private-training-1125.webp"
          srcSet="/img/courses/private-training-700.webp 700w, /img/courses/private-training-1125.webp 1125w"
          sizes="(max-width: 860px) 100vw, 50vw" alt="" fetchPriority="high" decoding="async" />
        <div className="pt-wrap pt-hero-in">
          <span className="pt-eyebrow">{tr('تدريب خاص · واحد لواحد', 'Private training · one to one')}</span>
          <h1>{tr(<>مدرّبٌ لك وحدك…<br /><em>وعلى وقتك.</em></>, <>A trainer just for you…<br /><em>on your time.</em></>)}</h1>
          <p className="pt-lead">
            {tr(
              'أيّ دورة من دوراتنا، مع المدرّب الذي تختاره، وفي المواعيد التي تناسبك. تدريب مكثّف بالمنهج نفسه، والوقت كلّه لك.',
              'Any of our courses, with the trainer you choose, at the times that suit you. Intensive training on the same curriculum, and all the time is yours.',
            )}
          </p>
          <div className="pt-modes" role="radiogroup" aria-label={tr('طريقة التدريب', 'Training format')}>
            <button type="button" role="radio" aria-checked={mode === 'onsite'} className={`pt-mode${mode === 'onsite' ? ' on' : ''}`} onClick={() => pickMode('onsite')}>
              <span className="pt-mode-h">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
                {tr('حضوري في عمّان', 'In person in Amman')}
              </span>
              <span className="pt-mode-s">{tr('في استوديو كاسيت · مكثّف · على وقتك', 'At Kaseet Studio · intensive · on your time')}</span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'live'} className={`pt-mode${mode === 'live' ? ' on' : ''}`} onClick={() => pickMode('live')}>
              <span className="pt-mode-h"><i className="pt-live" aria-hidden="true" />{tr('مباشر عن بُعد', 'Live remote')}</span>
              <span className="pt-mode-s">{tr('من أي مكان · مكثّف · على وقتك', 'From anywhere · intensive · on your time')}</span>
            </button>
          </div>
          <p className="pt-quote">{tr(
            <>السعر؟ <b>نفصّله على مقاسك</b>: حسب الدورة وعدد الساعات. اطلبه منّا على واتساب.</>,
            <>The price? <b>Tailored to you</b>: it depends on the course and the hours. Ask us on WhatsApp.</>,
          )}</p>
        </div>
      </section>

      {/* ── Pick a course ── */}
      <section className="pt-sec">
        <div className="pt-wrap">
          <span className="pt-step">1</span>
          <h2>{tr('اختر دورتك', 'Pick your course')}</h2>
          <p className="pt-sub">{tr('التدريب الخاص متاح في كل دوراتنا.', 'Private training is available in all our courses.')}</p>
          <div className="pt-courses">
            {COURSES.map((c) => (
              <button key={c.slug} type="button" aria-pressed={course === c.slug} className={`pt-course${course === c.slug ? ' on' : ''}`}
                onClick={() => setCourse(course === c.slug ? null : c.slug)}>
                <img src={c.img} alt="" loading="lazy" decoding="async" />
                <span className="pt-course-n">{isEn ? c.en : c.ar}</span>
                <span className="pt-tick" aria-hidden="true"><Check /></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pick a trainer ── */}
      <section className="pt-sec">
        <div className="pt-wrap">
          <span className="pt-step">2</span>
          <h2>{tr('اختر مدرّبك', 'Pick your trainer')}</h2>
          <p className="pt-sub">{tr('أو اترك الاختيار لنا، ونرشّح لك الأنسب لدورتك.', 'Or leave it to us and we will suggest the best fit for your course.')}</p>
          <div className="pt-trainers">
            {TRAINERS.map((t) => (
              <button key={t.slug} type="button" aria-pressed={trainer === t.slug} className={`pt-trainer${trainer === t.slug ? ' on' : ''}`}
                onClick={() => setTrainer(trainer === t.slug ? null : t.slug)}>
                {PHOTOS[t.slug] ? <img src={PHOTOS[t.slug]} alt="" loading="lazy" decoding="async" /> : <span className="pt-av" style={{ background: t.avatarColor }}>{(isEn ? t.nameEn : t.name).slice(0, 1)}</span>}
                <span className="pt-trainer-n">{isEn ? t.nameEn : t.name}</span>
                <span className="pt-trainer-r">{isEn ? t.titleEn : t.title}</span>
                <span className="pt-tick" aria-hidden="true"><Check /></span>
              </button>
            ))}
          </div>
          <p className="pt-more"><Link href="/trainers">{tr('تعرّف على المدرّبين أكثر ←', 'Meet the trainers →')}</Link></p>
        </div>
      </section>

      {/* ── Book ── */}
      <section className="pt-sec" id="pt-book">
        <div className="pt-wrap">
          <span className="pt-step">3</span>
          <h2>{tr('اطلب سعرك', 'Get your price')}</h2>
          <div className="pt-book">
            <div className="pt-sum">
              <div><span>{tr('الطريقة', 'Format')}</span><b>{modeName}</b></div>
              <div><span>{tr('الدورة', 'Course')}</span><b>{courseObj ? (isEn ? courseObj.en : courseObj.ar) : tr('لم تحدّد بعد', 'Not picked yet')}</b></div>
              <div><span>{tr('المدرّب', 'Trainer')}</span><b>{trainerObj ? (isEn ? trainerObj.nameEn : trainerObj.name) : tr('نرشّحه لك', 'We will suggest one')}</b></div>
            </div>
            <div className="pt-cta">
              <div className="pt-adv">
                <img src={advisor.img} alt="" loading="lazy" decoding="async" />
                <div><b>{advisor.name}</b><span>{tr('ترتّب معك المواعيد على واتساب', 'Arranges your times on WhatsApp')}</span></div>
              </div>
              <a className="pt-btn" href={waHref} target="_blank" rel="noopener noreferrer"><WhatsApp />{tr('اطلب السعر والمواعيد', 'Ask for price and times')}</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="pt-sec">
        <div className="pt-wrap">
          <h2>{tr('كيف يسير الأمر؟', 'How it works')}</h2>
          <ol className="pt-how">
            <li><b>{tr('تختار', 'You choose')}</b><span>{tr('الدورة، والمدرّب، وطريقة التدريب.', 'The course, the trainer and the format.')}</span></li>
            <li><b>{tr('نرتّب معاً', 'We arrange it together')}</b><span>{tr('نتّفق على المواعيد على واتساب، بما يناسبك.', 'We agree the times on WhatsApp, to suit you.')}</span></li>
            <li><b>{tr('تبدأ', 'You start')}</b><span>{tr('أنت والمدرّب والميكروفون… والوقت كلّه لك.', 'You, your trainer and the microphone… and all the time is yours.')}</span></li>
          </ol>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="pt-sec">
        <div className="pt-wrap pt-narrow">
          <h2>{tr('أسئلة سريعة', 'Quick questions')}</h2>
          <div className="pt-faq">
            {faq.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
