/**
 * CourseArabicLanguagePage — إتقان اللغة العربية وفنون النطق والأداء الصوتي
 * Content from the course brochure (public/brochures/arabic-language.pdf). Layout lives in CoursePageLayout.
 */

import { BookOpen, SlidersHorizontal, Star, Mic, FileText, Library, Award, PlayCircle, Users } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCoursePricing } from '../hooks/useCoursePricing';
import { useLang } from '@/i18n/LanguageContext';

import heroCover from '@assets/optimized/arabic-language-cover-900.webp';
import ranaImg   from '@assets/optimized/trainer-rana-900.webp';
import yaqoutImg from '@assets/optimized/yaqout-400.webp';

const ACCENT_INK = 'var(--ka-honey-ink, #9A6410)'; // page accent (honey) as text, follows the theme

type Tr = ReturnType<typeof useLang>['tr'];

const TITLE = ['إتقان اللغة العربية وفنون النطق والأداء الصوتي', 'Arabic Mastery: Pronunciation & Voice Performance'] as const;

const buildLectures = (tr: Tr) => [
  { title: tr('أصوات العربية ومخارج الحروف وضبط النطق السليم', 'Arabic sounds, articulation and correct pronunciation'), desc: tr('نطق العربية نطقاً سليماً مع ضبط مخارج الحروف بثقة كاملة.', 'Pronounce Arabic correctly, with full control of how each letter is articulated.') },
  { title: tr('التشكيل وضبط أواخر الكلمات ومنع اللحن في الأداء', 'Vowelling, word endings and avoiding errors in performance'), desc: tr('تجنّب اللحن والأخطاء الشائعة التي تُضعف أداء المعلّق أمام الميكروفون.', 'Avoid the errors and common mistakes that weaken a voice artist at the microphone.') },
  { title: tr('النبر والتنغيم وموسيقى الجملة العربية', 'Stress, intonation and the music of the Arabic sentence'), desc: tr('التحكّم في النبر والتنغيم لأداء صوتي معبّر ومتّزن.', 'Control stress and intonation for an expressive, balanced delivery.') },
  { title: tr('الوقف والابتداء وإدارة النَّفَس في القراءة الصوتية', 'Pausing, resuming and managing breath when reading aloud'), desc: tr('أين تقف ومن أين تبدأ، وكيف تدير نَفَسك على امتداد النص.', 'Where to pause, where to resume, and how to manage your breath across a text.') },
  { title: tr('قراءة النص الإعلامي والإخباري وضبطه لغوياً', 'Reading media and news texts and checking their language'), desc: tr('قراءة النصوص الإعلامية وضبطها لغوياً قبل التسجيل.', 'Read media texts and correct their language before you record.') },
  { title: tr('أداء النص الإعلاني والدرامي والسردي بصوت معبّر', 'Performing ad, drama and narrative texts expressively'), desc: tr('قراءة النصوص الإعلانية والسردية بصوت عربي سليم ومؤثّر.', 'Read ad and narrative texts in correct, compelling Arabic.') },
  { title: tr('تحرير النص وتهيئته للتعليق الصوتي والدبلجة', 'Editing a text and preparing it for voice-over and dubbing'), desc: tr('تحرير النص وتهيئته للأداء الصوتي بأسلوب عربي فصيح يجمع الوضوح والتأثير.', 'Edit a text and prepare it for voice performance in clear, impactful standard Arabic.') },
  { title: tr('التطبيقات العملية الكبرى ومشروع التخرّج المتكامل', 'Major practical work and the graduation project'), desc: tr('تطبّق كل ما تعلّمته على نصوص حقيقية، وتنجز مشروع تخرّجك.', 'Apply everything you learned to real texts and complete your graduation project.') },
];

const buildConfig = (tr: Tr): CoursePageLayoutProps => {
  const lectures = buildLectures(tr);
  const note = tr('ثماني جلسات، ساعتان لكل جلسة. وتسجيلات كل الجلسات متاحة لك كاملة عبر لوحة تحكم الطالب.', 'Eight two-hour sessions. Recordings of every session are available in full on your student dashboard.');
  return {
  courseSlug: 'arabic-language',
  accent: 'honey',
  title: tr(TITLE[0], TITLE[1]),
  categoryBadge: tr('اللغة العربية', 'Arabic language'),
  description: tr(
    'ثماني جلسات تضبط فيها النطق ومخارج الحروف والتشكيل، وتُتقن قراءة النص وأداءه بصوت عربي سليم ومؤثّر — بإشراف الإعلامية رنا العزام.',
    'Eight sessions to sharpen your pronunciation, articulation and vowelling, and read and perform a text in correct, compelling Arabic — led by broadcaster Rana Al-Azzam.',
  ),
  heroImage: heroCover,
  heroImagePosition: 'center 30%',
  showBackLink: false,
  installmentStyle: 'muted',

  modes: [
    {
      key: 'live',
      label: tr('مباشر عن بُعد', 'Live remote'),
      icon: 'wifi',
      platform: 'Google Meet',
      price: '150',
      currency: '$',
      cohortFilter: 'live',
      badgeSeats: tr('10 مقاعد', '10 seats'),
      badgeMeetings: tr('8 جلسات', '8 sessions'),
      badgeHours: tr('16 ساعة تدريبية', '16 training hours'),
      brochure: { href: '/brochures/arabic-language.pdf', label: tr('تحميل الكتيّب', 'Download brochure'), style: 'gold' },
      waPhone: '962771052222',
      waMessage: tr(
        'السلام عليكم، أرغب في الاستفسار عن دورة إتقان اللغة العربية وفنون النطق والأداء الصوتي (مباشر عن بُعد)',
        "Hello, I'd like to ask about the Arabic Mastery: Pronunciation & Voice Performance course (Live remote)",
      ),
      accentStyle: 'teal',
    },
  ],

  heroTrainers: [
    { img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam') },
  ],

  shareTitle: tr('إتقان اللغة العربية وفنون النطق والأداء الصوتي — كاسيت أكاديمي', 'Arabic Mastery: Pronunciation & Voice Performance — Kaseet Academy'),
  shareDescription: tr(
    'ثماني جلسات تضبط فيها النطق ومخارج الحروف والتشكيل مع رنا العزام',
    'Eight sessions on pronunciation, articulation and vowelling with Rana Al-Azzam',
  ),

  programDescription: tr(
    'المستمع لا يرى النص… يسمعه فقط. وكل حرف في غير مخرجه، وكل حركة في غير مكانها، يصله فوراً. هذه الدورة للمعلّقين الصوتيين والمذيعين ورواة الكتب الصوتية ومنشئي المحتوى الراغبين في نطق عربي سليم وأداء صوتي واثق: ثماني جلسات مباشرة عبر Google Meet، ساعتان لكل جلسة، بإشراف الإعلامية رنا العزام.',
    'The listener never sees the text… they only hear it. Every misplaced letter or vowel reaches them instantly. This course is for voice artists, broadcasters, audiobook narrators and content creators who want correct Arabic pronunciation and a confident delivery: eight live two-hour sessions on Google Meet, led by broadcaster Rana Al-Azzam.',
  ),

  advisors: [
    { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة التسجيل · مباشر عن بُعد', 'Enrolment advisor · Live remote'), img: yaqoutImg, href: 'https://wa.me/962771052222' },
  ],

  goals: [
    { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />,               title: tr('نطق سليم ومخارج مضبوطة', 'Correct pronunciation, precise articulation'), text: tr('نطق العربية نطقاً سليماً مع ضبط مخارج الحروف والتشكيل بثقة كاملة.', 'Pronounce Arabic correctly, with full command of articulation and vowelling.') },
    { icon: <SlidersHorizontal size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('النبر والتنغيم والوقف', 'Stress, intonation and pausing'),                text: tr('التحكّم في النبر والتنغيم والوقف والابتداء لأداء صوتي معبّر ومتّزن.', 'Control stress, intonation and pausing for an expressive, balanced delivery.') },
    { icon: <Star size={22} strokeWidth={1.8} color={ACCENT_INK} />,              title: tr('وداعاً للّحن', 'No more slips'),                                   text: tr('تجنّب اللحن والأخطاء الشائعة التي تُضعف أداء المعلّق أمام الميكروفون.', 'Avoid the errors and common mistakes that weaken a voice artist at the microphone.') },
    { icon: <BookOpen size={22} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('نص مضبوط قبل التسجيل', 'A checked text before you record'),           text: tr('قراءة النصوص الإعلامية والإعلانية والسردية وضبطها لغوياً قبل التسجيل.', 'Read media, ad and narrative texts and correct their language before recording.') },
    { icon: <FileText size={22} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('نص جاهز للأداء', 'A text ready to perform'),                          text: tr('تحرير النص وتهيئته للأداء الصوتي بأسلوب عربي فصيح يجمع الوضوح والتأثير.', 'Edit a text and prepare it for voice performance in clear, impactful standard Arabic.') },
  ],

  outcomes: [
    { icon: <Library size={22} strokeWidth={1.8} color={ACCENT_INK} />,    title: tr('حقيبة مرجعية', 'A reference kit'),                 text: tr('بطاقات نطق ومخارج الحروف، ونماذج نصوص للتدريب الصوتي.', 'Pronunciation and articulation cards, plus sample texts for voice practice.') },
    { icon: <PlayCircle size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('تسجيلات كل الجلسات', 'Every session recorded'),        text: tr('متاحة كاملة عبر لوحة تحكم الطالب، ترجع لها متى شئت.', 'Available in full on your student dashboard, whenever you need them.') },
    { icon: <Users size={22} strokeWidth={1.8} color={ACCENT_INK} />,      title: tr('شبكة خرّيجي كاسيت', 'The Kaseet graduate network'), text: tr('انضمام تلقائي لشبكة خرّيجي كاسيت للفرص والتعليق الصوتي.', 'Automatic membership of the Kaseet graduate network for voice-over opportunities.') },
    { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />,      title: tr('شهادة إتمام رسمية', 'Official certificate'),         text: tr('معتمدة من وجيز وكاسيت.', 'Accredited by Wajeez and Kaseet.') },
  ],

  graduationProject: {
    title: tr('مشروع التخرّج · الجلسة الثامنة', 'Graduation project · session eight'),
    intro: tr(
      'في الجلسة الأخيرة تجمع كل ما تعلّمته: <strong style="color:var(--ka-ink,#18202F)">التطبيقات العملية الكبرى ومشروع التخرّج المتكامل.</strong>',
      'In the final session you bring it all together: <strong style="color:var(--ka-ink,#18202F)">major practical work and the complete graduation project.</strong>',
    ),
    finalOutput: tr('مشروع تخرّج متكامل + شهادة إتمام رسمية معتمدة من وجيز وكاسيت.', 'A complete graduation project + an official certificate accredited by Wajeez and Kaseet.'),
  },

  curriculumModes: [
    { key: 'live',   label: tr('مباشر عن بُعد', 'Live remote'), icon: 'wifi',    accentStyle: 'teal', lectures, note },
  ],

  trainers: [
    {
      img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam'), title: tr('إعلامية، ومدرّبة أداء، ومختصة في التحرير والتدقيق اللغوي', 'Broadcaster, performance coach, language editor and proofreader'),
      bio: tr(
        'معدّة ومقدّمة برامج فضائية وإذاعية وبودكاست معتمدة، عملت مع قناة رؤيا وقناة صاد وإقرأ وإذاعة حياة إف إم. عملت محرّرة ومدقّقة لغوية في مجمع اللغة العربية ومذيعة في إذاعته. حاصلة على بكالوريوس اللغة العربية بتقدير جيد جداً من جامعة اليرموك، وعلى المركز الأول في امتحان الكفاءة على مستوى الجامعة، كما حصدت المركز الثاني عربياً لأفضل إنتاج إعلامي حول المرأة العربية.',
        'An accredited producer and presenter of TV, radio and podcast programmes who has worked with Roya TV, Saad TV, Iqraa and Hayat FM. She was an editor and proofreader at the Arabic Language Academy and a presenter on its radio. She holds a BA in Arabic (Very Good) from Yarmouk University, came first in the university-wide proficiency exam, and won second place in the Arab world for best media production on Arab women.',
      ),
      badges: [
        { label: tr('مجمع اللغة العربية — محرّرة', 'Editor — Arabic Language Academy'), type: 'qual'    },
        { label: tr('المركز الثاني عربياً', '2nd in the Arab world'),               type: 'achieve' },
        { label: tr('بكالوريوس لغة عربية — اليرموك', 'BA Arabic — Yarmouk'),        type: 'qual'    },
      ],
    },
  ],
  };
};

export default function CourseArabicLanguagePage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr(TITLE[0], TITLE[1]),
    description: tr(
      'دورة مباشرة عن بُعد مع رنا العزام: ضبط النطق ومخارج الحروف والتشكيل والنبر والتنغيم للمعلّق الصوتي. 8 جلسات · 16 ساعة. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
      'A live remote course with Rana Al-Azzam: pronunciation, articulation, vowelling, stress and intonation for voice artists. 8 sessions · 16 hours. Wajeez-accredited certificate — Kaseet Academy.',
    ),
  });
  const config = useMemo(() => buildConfig(tr), [tr]);
  const { pricing, notFound } = useCoursePricing('arabic-language');
  const [, navigate] = useLocation();
  useEffect(() => { if (notFound) navigate('/'); }, [notFound, navigate]);
  if (notFound) return null;

  const dynamicConfig = {
    ...config,
    modes: config.modes.map(m => ({
      ...m,
      ...(m.key === 'onsite' && pricing?.onsitePriceJOD != null && { price: String(pricing.onsitePriceJOD) }),
      ...(m.key === 'live'   && pricing?.livePriceUSD  != null && { price: String(pricing.livePriceUSD) }),
    })),
  };
  return <CoursePageLayout {...dynamicConfig} />;
}
