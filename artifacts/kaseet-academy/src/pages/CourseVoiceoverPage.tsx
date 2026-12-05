/**
 * CourseVoiceoverPage — أساسيات التعليق والأداء الصوتي
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { AudioLines, Volume2, SlidersHorizontal, Mic, Sparkles, Briefcase, AudioWaveform, Award } from 'lucide-react';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCoursePricing } from '../hooks/useCoursePricing';

import ayaImg    from '@assets/optimized/auto/اية_القماز_1786367975413.webp';
import yaqoutImg from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1786367971950.webp';
import yasar     from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import rana      from '@assets/optimized/trainer-rana-900.webp';
import omar      from '@assets/trainer-omar_1785428945248.jpg';
import heroCover from '@assets/optimized/voiceover-cover-900.webp';

const GOLD_INK = '#8A6200';

const config: CoursePageLayoutProps = {
  courseSlug: 'voiceover',
  title: 'أساسيات التعليق والأداء الصوتي',
  categoryBadge: 'أساسيات التعليق',
  levelBadge: 'مبتدئ لمتوسط',
  description: 'البرنامج التأسيسي الشامل لتعليق الصوت: من بناء الصوت وتطوير النطق إلى إنتاج ديمو صوتي احترافي في استوديوهات كاسيت.',
  heroImage: heroCover,
  heroImagePosition: '50% 78%',
  showBackLink: true,
  installmentStyle: 'green',

  modes: [
    {
      key: 'onsite',
      label: 'حضوري',
      icon: 'map-pin',
      platform: 'استوديو كاسيت',
      price: '216',
      currency: 'JOD',
      cohortFilter: 'onsite',
      badgeSeats: '10 مقاعد حضوري',
      badgeMeetings: '8 محاضرات',
      badgeHours: '16 ساعة',
      brochure: { href: '/brochures/voiceover-inperson.pdf', label: 'بروشور الحضوري', style: 'gold' },
      waPhone: '962790234483',
      waMessage: 'السلام عليكم، أرغب في التسجيل في دورة أساسيات التعليق والأداء الصوتي (حضوري)',
      accentStyle: 'gold',
      currencyNote: 'يُحصَّل ما يعادله بالدولار · قد يضيف بنكك 2–3% عمولة تحويل',
    },
    {
      key: 'live',
      label: 'مباشر تفاعلي (Online LIVE)',
      icon: 'wifi',
      platform: 'Google Meet',
      price: '150',
      currency: '$',
      cohortFilter: 'live',
      badgeSeats: '10 مقاعد أونلاين',
      badgeMeetings: '6 محاضرات',
      badgeHours: '12 ساعة',
      brochure: { href: '/brochures/voiceover-online.pdf', label: 'بروشور الأونلاين', style: 'teal' },
      waPhone: '962771052222',
      waMessage: 'السلام عليكم، أرغب في التسجيل في دورة أساسيات التعليق والأداء الصوتي (مباشر تفاعلي Online LIVE)',
      accentStyle: 'teal',
    },
  ],
  defaultModeKey: 'onsite',

  heroTrainers: [
    { img: rana,  name: 'رنا العزام' },
    { img: yasar, name: 'يسار عبده' },
    { img: omar,  name: 'عمر الدرابكة' },
  ],

  shareTitle: 'أساسيات التعليق والأداء الصوتي — كاسيت أكاديمي',
  shareDescription: 'البرنامج التأسيسي الشامل لتعليق الصوت مع يسار عبده ورنا العزام وعمر الدرابكة',

  programDescription: 'يمنحك هذا البرنامج التأسيسيّ أساساً صوتيّاً راسخاً: من ضبط المخارج والتنفّس، إلى التحكّم في الطبقات والأداء الانفعالي، وصولاً إلى استوديو كاسيت حيث تُسجّل ديموك الصوتي الأول في بيئة احترافية حقيقية.',

  advisors: [
    { name: 'آية القماز',      role: 'مستشارة التسجيل · حضوري',         img: ayaImg,    href: 'https://wa.me/962790234483' },
    { name: 'ياقوت الخشاشنة', role: 'مستشارة التسجيل · مباشر تفاعلي',  img: yaqoutImg, href: 'https://wa.me/962771052222' },
  ],

  goals: [
    { icon: <AudioLines size={20} strokeWidth={1.8} color={GOLD_INK} />,        title: 'ألوان التعليق الصوتي',     text: 'إتقان جميع ألوان التعليق الصوتي: الإعلانات، الرد الآلي، الكتب الصوتية، الوثائقيات، الأخبار والدوبلاج.' },
    { icon: <Volume2 size={20} strokeWidth={1.8} color={GOLD_INK} />,           title: 'مخارج الحروف والنطق',     text: 'تحسين مخارج الحروف وضبط الأداء اللغوي والتخلص من عيوب النطق.' },
    { icon: <SlidersHorizontal size={20} strokeWidth={1.8} color={GOLD_INK} />, title: 'الطبقات الصوتية والإيقاع', text: 'التحكم بالطبقات الصوتية والإيقاع والنَفَس واكتساب مرونة صوتية كاملة.' },
    { icon: <Mic size={20} strokeWidth={1.8} color={GOLD_INK} />,               title: 'كسر رهبة الميكروفون',     text: 'التأقلم الكامل مع البيئة الصوتية الاحترافية والعمل بثقة تامة.' },
    { icon: <Sparkles size={20} strokeWidth={1.8} color={GOLD_INK} />,          title: 'الثقة والحضور الصوتي',    text: 'بناء شخصية صوتية قوية تعكس الاحترافية أمام العملاء وشركات الإنتاج.' },
    { icon: <Briefcase size={20} strokeWidth={1.8} color={GOLD_INK} />,         title: 'التواصل المهني',           text: 'فهم سوق العمل الصوتي والتفاعل مع التوجيهات الإخراجية بكفاءة.' },
  ],

  outcomes: [
    { icon: <AudioWaveform size={22} strokeWidth={1.8} color={GOLD_INK} />, title: 'تسجيلات استوديو عالية الجودة',       text: 'عيّنات صوتية احترافية مسجّلة بأحدث اللاقطات داخل استوديوهات كاسيت الفعلية.' },
    { icon: <Mic  size={22} strokeWidth={1.8} color={GOLD_INK} />,          title: 'ديمو صوتي احترافي (Voice Demo CV)', text: 'ملفّ صوتي متكامل مُهندَس بأحدث المؤثّرات، يستعرض خامات صوتك في مختلف ألوان التعليق.' },
    { icon: <Award size={22} strokeWidth={1.8} color={GOLD_INK} />,         title: 'شهادة معتمدة رسمياً',               text: 'شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.' },
  ],

  graduationProject: {
    intro: 'بعد إتمام محاضرات الدورة، تبدأ مرحلة الإنتاج الفعلي: <strong style="color:#18202F">تحجز الاستوديو ثلاث جلسات، كلّ جلسة ساعة واحدة، بإشراف مهندس الصوت.</strong>',
    sessions: [
      { num: '1+2', title: 'الجلسة الأولى والثانية — التمرين على نصوصك', body: 'تتمرّن على المايك في بيئة تسجيل حقيقية، ويُصحَّح أداؤك جملةً بجملة، عبر ألوان التعليق التي درستها: الإعلان، والوثائقي، والسرد، والرد الآلي.' },
      { num: '3',   title: 'الجلسة الثالثة — تسجيل مشروعك',              body: 'جلسة تسجيل احترافية تُنتج فيها عملك النهائي، شاملاً كلّ الألوان الصوتية التي تدرّبت عليها.' },
    ],
    finalOutput: 'ديمو صوتي احترافي (Voice Demo CV) منتَج بيد مهندس صوت متخصّص، بعد الهندسة والمكساج والماسترنج — جاهز لإرساله إلى العملاء وشركات الإنتاج.',
  },

  curriculumModes: [
    {
      key: 'onsite',
      label: 'حضوري',
      icon: 'map-pin',
      accentStyle: 'gold',
      lectures: [
        { title: 'الصوت وأساسيات الأداء',         desc: 'فهم الصوت، خصائصه، وكيفية استخدامه في الأداء الصوتي.' },
        { title: 'التنفّس والتحكم بالصوت',        desc: 'تدريب عملي على التنفّس، دعم الصوت، والتحكم في النبرة والإيقاع.' },
        { title: 'أعضاء النطق ومخارج الحروف',     desc: 'التعرّف إلى أعضاء النطق، وضبط المخارج والوضوح أثناء الأداء.' },
        { title: 'الاستماع والنقد السمعي',        desc: 'تطوير القدرة على الاستماع، تحليل الأداء، واكتشاف نقاط القوة ومجالات التطوير.' },
        { title: 'اللغة العربية للمعلّق الصوتي',  desc: 'النطق السليم، التشكيل، سلامة القراءة، والتعامل مع النصوص الصوتية.' },
        { title: 'التعبير والأداء الصوتي',        desc: 'التحكم في المشاعر، النبرة، الإيقاع، والوقفات بما يخدم المعنى.' },
        { title: 'ألوان التعليق الصوتي',          desc: 'التدريب العملي على الإعلان، والوثائقي، والسرد، والأنماط المختلفة للأداء الصوتي.' },
        { title: 'التطبيق المهني والانطلاق',      desc: 'تطبيق متكامل على نصوص حقيقية، وتوجيهات عملية للاستعداد لسوق العمل وبناء الملف الصوتي.' },
      ],
      note: 'التطبيق العملي في الاستوديو يبدأ مبكرًا ويستمر طوال البرنامج، مع الانتقال التدريجي بين مهارات الأداء وألوان التعليق الصوتي.',
    },
    {
      key: 'live',
      label: 'مباشر تفاعلي (Online LIVE)',
      icon: 'wifi',
      accentStyle: 'teal',
      lectures: [
        { title: 'الاستوديو المنزلي والمعدات',     desc: 'التعرّف إلى بيئة التسجيل المنزلية، اختيار المعدات المناسبة، وضبط إعدادات التسجيل.' },
        { title: 'أساسيات الصوت والتنفس',          desc: 'فهم الصوت، التحكم في التنفّس، ودعم الأداء الصوتي.' },
        { title: 'النطق ومخارج الحروف',            desc: 'تطوير وضوح النطق، ضبط المخارج، وتحسين سلامة الأداء.' },
        { title: 'اللغة العربية للمعلّق الصوتي',   desc: 'سلامة القراءة، التشكيل، التعامل مع النص، ومهارات الأداء اللغوي.' },
        { title: 'التعبير والأداء الصوتي',         desc: 'التحكم في النبرة، الإيقاع، الوقفات، والانفعالات بما يخدم المعنى.' },
        { title: 'التطبيق الصوتي والاستعداد المهني', desc: 'تطوير الأداء من خلال نصوص متنوعة، والتطبيق على ألوان التعليق الصوتي المختلفة، مع توجيه عملي للاستعداد لسوق العمل.' },
      ],
      note: 'التطبيق العملي يبدأ مبكرًا ويستمر طوال البرنامج — بعد تأسيس مهارات الصوت والاستوديو، يبدأ التدريب العملي على نصوص وألوان مختلفة من التعليق الصوتي، ويتطور الأداء تدريجيًا مع كل لقاء.',
      gradNote: 'مشروع التخرّج: 3 جلسات إنتاج مباشرة مع مهندس الصوت، لتنفيذ تطبيقات صوتية حقيقية وإخراج ملفات جاهزة للاستخدام المهني — تمامًا كما في التدريب الحضوري، ولكن عن بُعد.',
    },
  ],

  trainers: [
    {
      img: yasar, name: 'يسار عبده', title: 'مدربة إعلامية وخبيرة تعليق صوتي',
      bio: 'مدربة معتمدة لدى الأمم المتحدة والمؤسسات الوطنية، بخبرة تزيد على عشرين عاماً في الإعلام والتعليق الصوتي والتدريب المهني. تحمل درجة البكالوريوس في اللغة الإنجليزية وعلم الأصوات (Phonetics)، ودرجة الماجستير في حقوق الإنسان والتنمية البشرية. خبرتها تشمل الدبلجة، الأخبار، الأفلام الوثائقية، الكتب الصوتية، والتعليق الصوتي الإعلاني.',
      badges: [
        { label: '+5,000 طالب مدرَّب',      type: 'achieve' },
        { label: 'خبرة +20 سنة',             type: 'achieve' },
        { label: 'معتمدة لدى الأمم المتحدة', type: 'cert'    },
      ],
    },
    {
      img: rana, name: 'رنا العزام', title: 'إعلامية ومدربة أداء ومختصة بالتحرير اللغوي',
      bio: 'الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلامي حول المرأة العربية.',
      badges: [
        { label: 'قنوات فضائية وإذاعات',        type: 'qual'    },
        { label: 'جوائز إعلامية',               type: 'achieve' },
        { label: 'بكالوريوس لغة عربية — اليرموك', type: 'qual'    },
      ],
    },
    {
      img: omar, name: 'عمر الدرابكة', title: 'معلق صوتي محترف ومدرب أداء وإلقاء',
      bio: 'معلق صوتي محترف ومدرب أداء وإلقاء. سجّل بصوته مئات الأفلام الوثائقية والإعلانات التجارية لكبرى الشركات والمؤسسات الإعلامية في الخليج والشرق الأوسط. حاصل على دبلوم الإعلام من الأكاديمية العالمية للفنون والإبداع بفلوريدا، ويمتلك خبرة واسعة في التدريب الصوتي والتمكين اللغوي تتجاوز 12 عاماً.',
      badges: [
        { label: 'مئات الأعمال المسجلة', type: 'achieve' },
        { label: 'خبرة +12 سنة',         type: 'achieve' },
        { label: 'دبلوم إعلام — فلوريدا', type: 'qual'    },
      ],
    },
  ],
};

export default function CourseVoiceoverPage() {
  usePageMeta({
    title: 'أساسيات التعليق والأداء الصوتي',
    description: 'البرنامج التأسيسي الشامل لتعليق الصوت مع يسار عبده ورنا العزام وعمر الدرابكة. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
  });
  const { pricing, notFound } = useCoursePricing('voiceover');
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
