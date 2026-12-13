/**
 * CoursePresenterPage — الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { Tv, Mic, Volume2, BookOpen, Video, Briefcase, Award } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCoursePricing } from '../hooks/useCoursePricing';
import { useLang } from '@/i18n/LanguageContext';

import heroCover from '@assets/optimized/presenter-cover-900.webp';
import ranaImg   from '@assets/optimized/trainer-rana-900.webp';
import ayaImg    from '@assets/optimized/auto/اية_القماز_1785619557679.webp';

const ACCENT_INK = 'var(--ka-acc-ink, #8A6200)'; // page accent (coral) as text, follows the theme

type Tr = ReturnType<typeof useLang>['tr'];

const buildConfig = (tr: Tr): CoursePageLayoutProps => ({
  courseSlug: 'presenter',
  accent: 'coral',
  title: tr('الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي', 'Intensive Course: Professional Presenting & Digital Media Skills'),
  categoryBadge: tr('الإعلام والتقديم', 'Media & presenting'),
  description: tr(
    'ثماني جلسات مكثّفة تنتقل فيها من التحرير الصحفي إلى الظهور الاحترافي أمام الكاميرا — بإشراف الإعلامية رنا العزام.',
    'Eight intensive sessions that take you from news writing to a confident, professional presence on camera — led by broadcaster Rana Al-Azzam.',
  ),
  heroImage: heroCover,
  heroImagePosition: 'center 40%',
  showBackLink: false,
  installmentStyle: 'muted',

  modes: [
    {
      key: 'onsite',
      label: tr('حضوري', 'In-person'),
      icon: 'map-pin',
      platform: tr('استوديو كاسيت — عمّان', 'Kaseet Studio — Amman'),
      price: '180',
      currency: 'JOD',
      cohortFilter: 'onsite',
      badgeSeats: tr('10 طلاب', '10 students'),
      badgeMeetings: tr('8 جلسات', '8 sessions'),
      badgeHours: tr('16 ساعة تدريبية', '16 training hours'),
      brochure: { href: '/brochures/presenter.pdf', label: tr('تحميل البروشور', 'Download brochure'), style: 'gold' },
      waPhone: '962790234483',
      waMessage: tr(
        'السلام عليكم، أرغب في الاستفسار عن الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي (حضوري)',
        "Hello, I'd like to ask about the Intensive Course: Professional Presenting & Digital Media Skills (in-person)",
      ),
      accentStyle: 'gold',
    },
  ],

  heroTrainers: [
    { img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam') },
  ],

  shareTitle: tr('الدورة المكثفة: المذيع المحترف — كاسيت أكاديمي', 'Intensive Course: Professional Presenting — Kaseet Academy'),
  shareDescription: tr(
    'من التحرير الصحفي إلى الحضور أمام الكاميرا — 8 جلسات حضورية بإشراف رنا العزام',
    'From news writing to on-camera presence — 8 in-person sessions led by Rana Al-Azzam',
  ),

  programDescription: tr(
    'دورة مكثّفة تجمع بين تحرير الخبر الصحفي وقواعد الإلقاء أمام الكاميرا، مع التدريب الفعلي على التغطية الميدانية وإدارة الحوار. ثماني جلسات عملية تخرج فيها بتقرير ميداني حقيقي وشهادة مهنية معتمدة.',
    'An intensive course that combines news writing with on-camera delivery, plus real practice in field reporting and interviewing. Eight hands-on sessions that leave you with a genuine field report and an accredited professional certificate.',
  ),

  advisors: [
    { name: tr('آية القماز', 'Aya Al-Qammaz'), role: tr('مستشارة التسجيل · حضوري', 'Enrolment advisor · In-person'), img: ayaImg, href: 'https://wa.me/962790234483' },
  ],

  goals: [
    { icon: <Tv size={22} strokeWidth={1.8} color={ACCENT_INK} />,       title: tr('التحرير الصحفي الاحترافي', 'Professional news writing'),     text: tr('إتقان هرم الأخبار المقلوب، الأسئلة الخمس، وكتابة التقارير بمعايير غرف الأخبار العالمية.', 'Master the inverted pyramid and the 5 Ws, and write reports to international newsroom standards.') },
    { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />,       title: tr('الإلقاء أمام الكاميرا', 'On-camera delivery'),               text: tr('تقنيات الإلقاء المرئي: الصوت والنبرة والإيقاع والتعامل مع الـ teleprompter بثقة احترافية.', 'On-screen delivery techniques: voice, tone, pace and working the teleprompter with professional confidence.') },
    { icon: <Volume2 size={22} strokeWidth={1.8} color={ACCENT_INK} />,   title: tr('لغة الجسد والحضور البصري', 'Body language and screen presence'), text: tr('قراءة لغة الجسد وتوظيفها في الأداء الإعلامي — التعبير بالعيون والوجه واليدين والوضعية.', 'Read body language and use it on air — expression through the eyes, face, hands and posture.') },
    { icon: <BookOpen size={22} strokeWidth={1.8} color={ACCENT_INK} />,  title: tr('فن إدارة الحوار', 'The art of the interview'),             text: tr('إدارة الحوار المرئي والمسموع: التحضير، طرح الأسئلة، والتعامل مع المتحدثين الصعبين.', 'Running TV and radio interviews: preparation, asking the right questions and handling difficult guests.') },
    { icon: <Video size={22} strokeWidth={1.8} color={ACCENT_INK} />,     title: tr('التغطية الميدانية والبث', 'Field reporting and broadcast'),   text: tr('مهارات العمل في الميدان، التقرير المباشر، وإعداد التحقيقات الصحفية المرئية الاحترافية.', 'Working in the field, reporting live and putting together professional video investigations.') },
    { icon: <Briefcase size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('النزاهة والتحقق الإعلامي', 'Media integrity and fact-checking'), text: tr('معايير التثبّت من المعلومات وتحرّي الدقة في عصر السوشيال ميديا — أدوات ومنهجية.', 'Standards for verifying information and ensuring accuracy in the social media age — tools and method.') },
  ],

  outcomes: [
    { icon: <Tv size={22} strokeWidth={1.8} color={ACCENT_INK} />,    title: tr('تقرير صحفي ميداني متكامل', 'A complete field news report'),   text: tr('إنتاج تقرير صحفي احترافي بمعايير غرف الأخبار، يُستخدم في المحفظة المهنية مباشرة.', 'Produce a professional news report to newsroom standards, ready for your portfolio.') },
    { icon: <Video size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('تسجيل تقديمي أمام الكاميرا', 'An on-camera presenting reel'), text: tr('تسجيل أداء تقديمي مُقيَّم مباشرةً من المدربة — وثيقة مهنية تُبرز قدراتك الإعلامية.', 'A presenting recording assessed directly by your trainer — a professional showcase of your media skills.') },
    { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('شهادة معتمدة رسمياً', 'Officially accredited certificate'),  text: tr('شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.', 'A certificate of completion accredited by Wajeez, the largest audio platform in the Middle East.') },
  ],

  graduationProject: {
    intro: tr(
      'في الجلسة الثامنة يُنتج كل متدرّب تقريراً ميدانياً متكاملاً بإشراف مباشر من المدربة: <strong style="color:var(--ka-ink,#18202F)">من التحرير والبحث والتحقق، إلى التقديم أمام الكاميرا وتقييم اللجنة.</strong>',
      'In the eighth session, every trainee produces a complete field report under the trainer\'s direct supervision: <strong style="color:var(--ka-ink,#18202F)">from writing, research and fact-checking to presenting on camera and a panel assessment.</strong>',
    ),
    sessions: [
      { num: '1', title: tr('مرحلة التحرير والبحث', 'Writing and research'),         body: tr('تحرير الموضوع وجمع المعلومات وتوثيقها وفق المعايير الصحفية المعتمدة في غرف الأخبار.', 'Writing the story and gathering and documenting information to established newsroom standards.') },
      { num: '2', title: tr('مرحلة التقديم والتقييم', 'Presenting and assessment'),   body: tr('تقديم التقرير أمام الكاميرا وأمام لجنة التقييم مع تغذية راجعة فورية ومفصّلة.', 'Presenting the report on camera and to the assessment panel, with immediate, detailed feedback.') },
    ],
    finalOutput: tr(
      'تقرير ميداني مكتمل الأركان + تسجيل تقديمي احترافي أمام الكاميرا + شهادة إتمام معتمدة من وجيز وكاسيت.',
      'A complete field report + a professional on-camera presenting recording + a certificate of completion accredited by Wajeez and Kaseet.',
    ),
  },

  curriculumModes: [
    {
      key: 'onsite',
      label: tr('حضوري', 'In-person'),
      icon: 'map-pin',
      accentStyle: 'gold',
      lectures: [
        { title: tr('التحرير الصحفي الاحترافي: الأسئلة الخمس والهرم المقلوب', 'Professional news writing: the 5 Ws and the inverted pyramid'), desc: tr('أسس التحرير الصحفي وأساليب الكتابة الإخبارية — من الهرم المقلوب إلى كتابة الخبر والتقرير بمعايير غرف الأخبار.', 'The foundations of news writing — from the inverted pyramid to writing stories and reports to newsroom standards.') },
        { title: tr('صياغة العناوين وهندسة التأثير الرقمي', 'Headline writing and digital impact'),                                  desc: tr('صياغة عناوين جاذبة ومقدمات موجزة ومؤثرة للأخبار والبرامج — التقنيات والأخطاء الشائعة والتطبيق الفوري.', 'Writing compelling headlines and short, punchy intros for news and programmes — techniques, common mistakes and instant practice.') },
        { title: tr('التحقق والنزاهة الإعلامية', 'Fact-checking and media integrity'),                                         desc: tr('معايير التثبّت من المعلومات وتحرّي الدقة في عصر السوشيال ميديا — الأدوات والمنهجية والمسؤولية المهنية.', 'Standards for verifying information in the social media age — tools, method and professional responsibility.') },
        { title: tr('أساسيات الإلقاء الاحترافي والتلوين الصوتي', 'Professional delivery and vocal colour'),                        desc: tr('تقنيات الإلقاء أمام الكاميرا: الصوت والنبرة والإيقاع والتعامل مع الـ teleprompter وأساليب التقديم.', 'On-camera delivery: voice, tone, pace, working the teleprompter and presenting styles.') },
        { title: tr('لغة الجسد والحضور أمام الكاميرا', 'Body language and on-camera presence'),                                   desc: tr('قراءة لغة الجسد وتوظيفها في الأداء الإعلامي — التعبير بالعيون والوجه واليدين والوضعية الجسدية الصحيحة.', 'Reading body language and using it on air — expression through the eyes, face, hands and correct posture.') },
        { title: tr('فن إدارة الحوار والمقابلات الصحفية', 'Interviewing and running a conversation'),                             desc: tr('فن إدارة الحوار المرئي والمسموع: التحضير، طرح الأسئلة، التعامل مع المتحدثين الصعبين.', 'Running TV and radio interviews: preparation, asking questions and handling difficult guests.') },
        { title: tr('التغطية الميدانية ومهارات المراسل الشامل', 'Field reporting and all-round correspondent skills'),           desc: tr('مهارات العمل في الميدان، التقرير المباشر، وإعداد التحقيقات الصحفية المرئية وفق معايير الاحترافية.', 'Working in the field, reporting live and producing video investigations to professional standards.') },
        { title: tr('يوم عملي ومفتوح — مشروع التخرّج والأسئلة', 'Open practical day — graduation project and Q&A'),              desc: tr('تقديم التقرير الميداني المتكامل أمام لجنة التقييم مع تغذية راجعة مباشرة ومفصّلة من المدربة.', 'Presenting your complete field report to the assessment panel, with direct, detailed feedback from the trainer.') },
      ],
      note: tr(
        'التطبيق العملي يبدأ من الجلسة الأولى — كل مهارة تُدرَّس تُطبَّق فوراً على نصوص وسيناريوهات حقيقية من عالم الإعلام.',
        'Hands-on practice starts from session one — every skill you learn is applied straight away to real media scripts and scenarios.',
      ),
    },
  ],

  trainers: [
    {
      img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam'), title: tr('إعلامية ومدربة أداء ومختصة بالتحرير اللغوي', 'Broadcaster, performance coach and language editor'),
      bio: tr(
        'الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلامي حول المرأة العربية.',
        'Broadcaster Rana Al-Azzam is an accredited producer and presenter of TV, radio and podcast programmes. She has worked with leading media outlets including Roya TV, Saad TV and Hayat FM, and spent years as an editor and proofreader at the Arabic Language Academy and a presenter on its radio station. She has run specialist training for media students at the University of Petra and for major government bodies, and won an award for best media production on Arab women.',
      ),
      badges: [
        { label: tr('قنوات فضائية وإذاعات', 'TV and radio'),                         type: 'qual'    },
        { label: tr('جوائز إعلامية', 'Media awards'),                                type: 'achieve' },
        { label: tr('بكالوريوس لغة عربية — اليرموك', 'BA Arabic — Yarmouk University'), type: 'qual'    },
      ],
    },
  ],
});

export default function CoursePresenterPage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي', 'Intensive Course: Professional Presenting & Digital Media Skills'),
    description: tr(
      'دورة مكثفة 16 ساعة مع المدربة رنا العزام. من التحرير الصحفي إلى الحضور أمام الكاميرا. شهادة معتمدة من وجيز — كاسيت أكاديمي بعمّان.',
      'A 16-hour intensive course with trainer Rana Al-Azzam. From news writing to on-camera presence. Wajeez-accredited certificate — Kaseet Academy, Amman.',
    ),
  });
  const config = useMemo(() => buildConfig(tr), [tr]);
  const { pricing, notFound } = useCoursePricing('presenter');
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
