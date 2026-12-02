/**
 * CoursePresenterPage — الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { Tv, Mic, Volume2, BookOpen, Video, Briefcase, Award } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation } from 'wouter';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCoursePricing } from '../hooks/useCoursePricing';

import heroCover from '@assets/optimized/presenter-cover-900.webp';
import ranaImg   from '@assets/optimized/trainer-rana-900.webp';
import ayaImg    from '@assets/optimized/auto/اية_القماز_1785619557679.webp';

const GOLD_INK = '#8A6200';

const config: CoursePageLayoutProps = {
  courseSlug: 'presenter',
  title: 'الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي',
  categoryBadge: 'الإعلام والتقديم',
  description: 'ثماني جلسات مكثّفة تنتقل فيها من التحرير الصحفي إلى الظهور الاحترافي أمام الكاميرا — بإشراف الإعلامية رنا العزام.',
  heroImage: heroCover,
  heroImagePosition: 'center 40%',
  showBackLink: false,
  installmentStyle: 'muted',

  modes: [
    {
      key: 'onsite',
      label: 'حضوري',
      icon: 'map-pin',
      platform: 'استوديو كاسيت — عمّان',
      price: '180',
      currency: 'JOD',
      cohortFilter: 'onsite',
      badgeSeats: '10 طلاب',
      badgeMeetings: '8 جلسات',
      badgeHours: '16 ساعة تدريبية',
      brochure: { href: '/brochures/presenter.pdf', label: 'تحميل البروشور', style: 'gold' },
      waPhone: '962790234483',
      waMessage: 'السلام عليكم، أرغب في الاستفسار عن الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي (حضوري)',
      accentStyle: 'gold',
    },
  ],

  heroTrainers: [
    { img: ranaImg, name: 'رنا العزام' },
  ],

  shareTitle: 'الدورة المكثفة: المذيع المحترف — كاسيت أكاديمي',
  shareDescription: 'من التحرير الصحفي إلى الحضور أمام الكاميرا — 8 جلسات حضورية بإشراف رنا العزام',

  programDescription: 'دورة مكثّفة تجمع بين تحرير الخبر الصحفي وقواعد الإلقاء أمام الكاميرا، مع التدريب الفعلي على التغطية الميدانية وإدارة الحوار. ثماني جلسات عملية تخرج فيها بتقرير ميداني حقيقي وشهادة مهنية معتمدة.',

  advisors: [
    { name: 'آية القماز', role: 'مستشارة التسجيل · حضوري', img: ayaImg, href: 'https://wa.me/962790234483' },
  ],

  goals: [
    { icon: <Tv size={22} strokeWidth={1.8} color={GOLD_INK} />,       title: 'التحرير الصحفي الاحترافي', text: 'إتقان هرم الأخبار المقلوب، الأسئلة الخمس، وكتابة التقارير بمعايير غرف الأخبار العالمية.' },
    { icon: <Mic size={22} strokeWidth={1.8} color={GOLD_INK} />,       title: 'الإلقاء أمام الكاميرا',   text: 'تقنيات الإلقاء المرئي: الصوت والنبرة والإيقاع والتعامل مع الـ teleprompter بثقة احترافية.' },
    { icon: <Volume2 size={22} strokeWidth={1.8} color={GOLD_INK} />,   title: 'لغة الجسد والحضور البصري', text: 'قراءة لغة الجسد وتوظيفها في الأداء الإعلامي — التعبير بالعيون والوجه واليدين والوضعية.' },
    { icon: <BookOpen size={22} strokeWidth={1.8} color={GOLD_INK} />,  title: 'فن إدارة الحوار',          text: 'إدارة الحوار المرئي والمسموع: التحضير، طرح الأسئلة، والتعامل مع المتحدثين الصعبين.' },
    { icon: <Video size={22} strokeWidth={1.8} color={GOLD_INK} />,     title: 'التغطية الميدانية والبث',  text: 'مهارات العمل في الميدان، التقرير المباشر، وإعداد التحقيقات الصحفية المرئية الاحترافية.' },
    { icon: <Briefcase size={22} strokeWidth={1.8} color={GOLD_INK} />, title: 'النزاهة والتحقق الإعلامي', text: 'معايير التثبّت من المعلومات وتحرّي الدقة في عصر السوشيال ميديا — أدوات ومنهجية.' },
  ],

  outcomes: [
    { icon: <Tv size={22} strokeWidth={1.8} color={GOLD_INK} />,    title: 'تقرير صحفي ميداني متكامل',    text: 'إنتاج تقرير صحفي احترافي بمعايير غرف الأخبار، يُستخدم في المحفظة المهنية مباشرة.' },
    { icon: <Video size={22} strokeWidth={1.8} color={GOLD_INK} />, title: 'تسجيل تقديمي أمام الكاميرا', text: 'تسجيل أداء تقديمي مُقيَّم مباشرةً من المدربة — وثيقة مهنية تُبرز قدراتك الإعلامية.' },
    { icon: <Award size={22} strokeWidth={1.8} color={GOLD_INK} />, title: 'شهادة معتمدة رسمياً',         text: 'شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.' },
  ],

  graduationProject: {
    intro: 'في الجلسة الثامنة يُنتج كل متدرّب تقريراً ميدانياً متكاملاً بإشراف مباشر من المدربة: <strong style="color:#18202F">من التحرير والبحث والتحقق، إلى التقديم أمام الكاميرا وتقييم اللجنة.</strong>',
    sessions: [
      { num: '1', title: 'مرحلة التحرير والبحث',     body: 'تحرير الموضوع وجمع المعلومات وتوثيقها وفق المعايير الصحفية المعتمدة في غرف الأخبار.' },
      { num: '2', title: 'مرحلة التقديم والتقييم',   body: 'تقديم التقرير أمام الكاميرا وأمام لجنة التقييم مع تغذية راجعة فورية ومفصّلة.' },
    ],
    finalOutput: 'تقرير ميداني مكتمل الأركان + تسجيل تقديمي احترافي أمام الكاميرا + شهادة إتمام معتمدة من وجيز وكاسيت.',
  },

  curriculumModes: [
    {
      key: 'onsite',
      label: 'حضوري',
      icon: 'map-pin',
      accentStyle: 'gold',
      lectures: [
        { title: 'التحرير الصحفي الاحترافي: الأسئلة الخمس والهرم المقلوب', desc: 'أسس التحرير الصحفي وأساليب الكتابة الإخبارية — من الهرم المقلوب إلى كتابة الخبر والتقرير بمعايير غرف الأخبار.' },
        { title: 'صياغة العناوين وهندسة التأثير الرقمي',                    desc: 'صياغة عناوين جاذبة ومقدمات موجزة ومؤثرة للأخبار والبرامج — التقنيات والأخطاء الشائعة والتطبيق الفوري.' },
        { title: 'التحقق والنزاهة الإعلامية',                               desc: 'معايير التثبّت من المعلومات وتحرّي الدقة في عصر السوشيال ميديا — الأدوات والمنهجية والمسؤولية المهنية.' },
        { title: 'أساسيات الإلقاء الاحترافي والتلوين الصوتي',               desc: 'تقنيات الإلقاء أمام الكاميرا: الصوت والنبرة والإيقاع والتعامل مع الـ teleprompter وأساليب التقديم.' },
        { title: 'لغة الجسد والحضور أمام الكاميرا',                         desc: 'قراءة لغة الجسد وتوظيفها في الأداء الإعلامي — التعبير بالعيون والوجه واليدين والوضعية الجسدية الصحيحة.' },
        { title: 'فن إدارة الحوار والمقابلات الصحفية',                      desc: 'فن إدارة الحوار المرئي والمسموع: التحضير، طرح الأسئلة، التعامل مع المتحدثين الصعبين.' },
        { title: 'التغطية الميدانية ومهارات المراسل الشامل',                 desc: 'مهارات العمل في الميدان، التقرير المباشر، وإعداد التحقيقات الصحفية المرئية وفق معايير الاحترافية.' },
        { title: 'يوم عملي ومفتوح — مشروع التخرّج والأسئلة',                desc: 'تقديم التقرير الميداني المتكامل أمام لجنة التقييم مع تغذية راجعة مباشرة ومفصّلة من المدربة.' },
      ],
      note: 'التطبيق العملي يبدأ من الجلسة الأولى — كل مهارة تُدرَّس تُطبَّق فوراً على نصوص وسيناريوهات حقيقية من عالم الإعلام.',
    },
  ],

  trainers: [
    {
      img: ranaImg, name: 'رنا العزام', title: 'إعلامية ومدربة أداء ومختصة بالتحرير اللغوي',
      bio: 'الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلاني حول المرأة العربية.',
      badges: [
        { label: 'قنوات فضائية وإذاعات',          type: 'qual'    },
        { label: 'جوائز إعلامية',                  type: 'achieve' },
        { label: 'بكالوريوس لغة عربية — اليرموك', type: 'qual'    },
      ],
    },
  ],
};

export default function CoursePresenterPage() {
  usePageMeta({
    title: 'الدورة المكثفة: المذيع المحترف ومهارات الإعلام الرقمي',
    description: 'دورة مكثفة 16 ساعة مع المدربة رنا العزام. من التحرير الصحفي إلى الحضور أمام الكاميرا. شهادة معتمدة من وجيز — كاسيت أكاديمي بعمّان.',
  });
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
