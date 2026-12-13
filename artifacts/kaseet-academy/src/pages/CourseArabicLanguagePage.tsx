/**
 * CourseArabicLanguagePage — تمكين اللغة العربية وفنون التحرير اللغوي
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { BookOpen, SlidersHorizontal, Star, Mic, Briefcase, Zap, FileText, Library, Award } from 'lucide-react';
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

const buildConfig = (tr: Tr): CoursePageLayoutProps => ({
  courseSlug: 'arabic-language',
  accent: 'honey',
  title: tr('تمكين اللغة العربية وفنون التحرير اللغوي', 'Arabic Language Mastery & the Art of Editing'),
  categoryBadge: tr('اللغة العربية', 'Arabic language'),
  description: tr(
    'جلسات مباشرة تتقن فيها النحو والصرف والإملاء وفنون التحرير، وتنتج نصوصاً عربية سليمة وبليغة — بإشراف الإعلامية رنا العزام.',
    'Live sessions where you master Arabic grammar, morphology, spelling and the craft of editing, and write correct, eloquent Arabic — led by broadcaster Rana Al-Azzam.',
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
      badgeMeetings: tr('6 جلسات', '6 sessions'),
      badgeHours: tr('12 ساعة تدريبية', '12 training hours'),
      brochure: { href: '/brochures/arabic-language.pdf', label: tr('تحميل البروشور', 'Download brochure'), style: 'gold' },
      waPhone: '962771052222',
      waMessage: tr(
        'السلام عليكم، أرغب في الاستفسار عن دورة تمكين اللغة العربية وفنون التحرير اللغوي (مباشر عن بُعد)',
        "Hello, I'd like to ask about the Arabic Language Mastery & the Art of Editing course (Live remote)",
      ),
      accentStyle: 'teal',
    },
  ],

  heroTrainers: [
    { img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam') },
  ],

  shareTitle: tr('تمكين اللغة العربية وفنون التحرير — كاسيت أكاديمي', 'Arabic Language Mastery & Editing — Kaseet Academy'),
  shareDescription: tr(
    'جلسات مباشرة تتقن فيها النحو والصرف والإملاء وفنون التحرير مع رنا العزام',
    'Live sessions on Arabic grammar, morphology, spelling and editing with Rana Al-Azzam',
  ),

  programDescription: tr(
    'دورة متكاملة تعالج اللغة العربية من جذورها: النحو والصرف والإملاء، مع فنون التحرير الأدبي والإعلامي المعاصر. جلسات مباشرة تحوّلك من كاتب صحيح إلى كاتب مؤثر — بإشراف الإعلامية رنا العزام.',
    'A complete course that tackles Arabic from the roots: grammar, morphology and spelling, together with the craft of modern literary and media editing. Live sessions that take you from writing correctly to writing with impact — led by broadcaster Rana Al-Azzam.',
  ),

  advisors: [
    { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة التسجيل · مباشر عن بُعد', 'Enrolment advisor · Live remote'), img: yaqoutImg, href: 'https://wa.me/962771052222' },
  ],

  goals: [
    { icon: <BookOpen size={22} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('النحو والصرف في الكتابة والتحدث', 'Grammar in writing and speech'),          text: tr('توظيف قواعد النحو والصرف بسلاسة في الكتابة والتحدث بثقة كاملة — من القاعدة إلى التطبيق الفوري.', 'Apply grammar and morphology smoothly in writing and speech with full confidence — from the rule to instant practice.') },
    { icon: <SlidersHorizontal size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('التحرير والتدقيق المعاصر', 'Modern editing and proofreading'),              text: tr('امتلاك أدوات تحرير النصوص ومراجعتها وتدقيقها بمعايير معاصرة مع القدرة على رصد الأخطاء وتصحيحها.', 'Gain the tools to edit, review and proofread texts to modern standards, spotting and fixing errors.') },
    { icon: <Star size={22} strokeWidth={1.8} color={ACCENT_INK} />,              title: tr('تجنّب الأخطاء الإعلامية الشائعة', 'Avoid common media mistakes'),             text: tr('تجنب الأخطاء الإملائية والأسلوبية الشائعة في الإعلام والمنصات الرقمية والتحدث بلغة سليمة ومهنية.', 'Avoid the spelling and style mistakes common in media and on digital platforms, and speak in correct, professional Arabic.') },
    { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />,               title: tr('نصوص عربية رصينة ومتماسكة', 'Solid, coherent Arabic texts'),                 text: tr('إنتاج نصوص عربية سليمة ومتماسكة بأسلوب رصين يجمع الفصاحة والإيجاز — يناسب الإعلام والمحتوى الرقمي.', 'Write correct, coherent Arabic in a measured style that is both eloquent and concise — right for media and digital content.') },
    { icon: <Briefcase size={22} strokeWidth={1.8} color={ACCENT_INK} />,         title: tr('تحليل النصوص وتشخيص الخلل اللغوي', 'Text analysis and diagnosing language issues'), text: tr('تطوير القدرة على تحليل النصوص الأدبية والإعلامية واكتشاف مواطن القوة والخلل اللغوي فيها بدقة.', 'Learn to analyse literary and media texts and pinpoint their strengths and language weaknesses precisely.') },
    { icon: <Zap size={22} strokeWidth={1.8} color={ACCENT_INK} />,               title: tr('البلاغة والأسلوب والرشاقة اللغوية', 'Rhetoric, style and fluency'),            text: tr('الأسلوب العربي وفنون رشاقة النص، والبلاغة الوظيفية في التحرير اللغوي المعاصر لرفع مستوى الكتابة.', 'Arabic style, the craft of a nimble text, and practical rhetoric in modern editing to raise the level of your writing.') },
  ],

  outcomes: [
    { icon: <FileText size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('نص عربي محرَّر جاهز للنشر', 'An edited Arabic text ready to publish'),      text: tr('مشروعك الختامي: نص إعلامي أو أدبي تحرّره وتدقّقه بنفسك، وتراجعه المدرّبة معك سطراً سطراً.', 'Your final project: a media or literary text you edit and proofread yourself, reviewed with the trainer line by line.') },
    { icon: <Library size={22} strokeWidth={1.8} color={ACCENT_INK} />,  title: tr('حقيبة مرجعية للقواعد والإملاء', 'A grammar and spelling reference kit'), text: tr('ملخّص عملي لقواعد النحو والإملاء والترقيم الأكثر استخداماً، ترجع إليه في عملك اليومي.', 'A practical summary of the most-used grammar, spelling and punctuation rules to keep at hand in your daily work.') },
    { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />,    title: tr('شهادة إتمام', 'Certificate of completion'),                                  text: tr('شهادة إتمام من كاسيت أكاديمي بالشراكة مع تطبيق وجيز.', 'A certificate of completion from Kaseet Academy in partnership with the Wajeez app.') },
  ],

  graduationProject: {
    intro: tr(
      'في الجلسة الأخيرة يُنتج كل متدرّب مشروعه الختامي بإشراف مباشر من المدربة: <strong style="color:var(--ka-ink,#18202F)">تحرير نصوص إعلامية وأدبية وأكاديمية مع تصويب فوري — وإنتاج المشروع النهائي.</strong>',
      'In the final session, every trainee produces their final project under the trainer\'s direct supervision: <strong style="color:var(--ka-ink,#18202F)">editing media, literary and academic texts with instant correction — and producing the final project.</strong>',
    ),
    sessions: [
      { num: '1', title: tr('التحرير والمراجعة اللغوية', 'Editing and language review'), body: tr('تطبيق شامل لمهارات التحرير والتدقيق على نصوص متنوعة مع تصويب فوري من المدربة.', 'Applying editing and proofreading skills across varied texts, with instant correction from the trainer.') },
      { num: '2', title: tr('المشروع الختامي المتكامل', 'The complete final project'),    body: tr('إنتاج نص عربي محرَّر ومدقَّق يجمع كل ما تعلّمته — وتقديمه لتقييم المدربة المباشر.', 'Producing an edited, proofread Arabic text that brings together everything you learned — submitted for the trainer\'s direct assessment.') },
    ],
    finalOutput: tr(
      'مشروع تحرير متكامل + شهادة إتمام معتمدة من وجيز وكاسيت.',
      'A complete editing project + a certificate of completion accredited by Wajeez and Kaseet.',
    ),
  },

  curriculumModes: [
    {
      key: 'live',
      label: tr('مباشر عن بُعد', 'Live remote'),
      icon: 'wifi',
      accentStyle: 'teal',
      lectures: [
        { title: tr('النظام اللغوي في العربية وتفكيك الأخطاء الشائعة', 'How Arabic works and unpacking common mistakes'),          desc: tr('فهم منظومة اللغة العربية وبنية الجملة — الأساس الذي تُبنى عليه كل المهارات اللغوية والكتابية.', 'Understanding the Arabic language system and sentence structure — the foundation for every language and writing skill.') },
        { title: tr('النحو الوظيفي وبناء الجمل المستقيمة', 'Functional grammar and well-formed sentences'),                       desc: tr('نحو عملي: إعراب الجمل في السياق الحقيقي، بناء الجمل الاسمية والفعلية وتطبيقها في التحرير.', 'Practical grammar: parsing sentences in real context, building nominal and verbal sentences and using them in editing.') },
        { title: tr('الأساليب اللغوية والتوظيف الأدائي', 'Language styles and how to use them'),                                   desc: tr('أنماط التعبير العربي المختلفة: الخبري والإنشائي، المباشر والأدبي — وكيف تختار الأسلوب لكل سياق.', 'The different modes of Arabic expression: declarative and expressive, direct and literary — and how to choose the right one for each context.') },
        { title: tr('علم الصرف الوظيفي وصياغة الألفاظ المشتقة', 'Functional morphology and derived forms'),                          desc: tr('أوزان الأفعال والمصادر والمشتقات — مفتاح توسيع المعجم الذهني واستخدام الألفاظ بدقة ومرونة.', 'Verb patterns, verbal nouns and derivatives — the key to a richer vocabulary and using words with precision and flexibility.') },
        { title: tr('سلامة الإملاء وعلامات الترقيم في الإعلام الجديد', 'Spelling and punctuation in new media'),                    desc: tr('قواعد الإملاء الحاسمة: الهمزات، التاء المربوطة والمفتوحة، الألف اللينة — مع تدريبات تصحيح نصوص.', 'The spelling rules that matter: hamzas, taa marbuta and open taa, alif maqsura — with text-correction exercises.') },
        { title: tr('الأسلوب العربي وفنون رشاقة النص', 'Arabic style and a nimble text'),                                          desc: tr('تقنيات تحسين الأسلوب وبناء الفقرات وتدفق الأفكار — الانتقال من الصحيح إلى المؤثر.', 'Techniques for improving style, building paragraphs and keeping ideas flowing — moving from correct to compelling.') },
        { title: tr('البلاغة الوظيفية وفنون التحرير اللغوي المعاصر', 'Practical rhetoric and modern editing'),                     desc: tr('علمَا البيان والبديع: التشبيه والاستعارة والمجاز — كيف ترفع مستوى كتابتك وتُحيي النص.', 'Figurative language and embellishment: simile, metaphor and figurative speech — how to lift your writing and bring a text to life.') },
        { title: tr('التطبيقات العملية الكبرى ومشروع التخرّج المتكامل', 'Major practical work and the graduation project'),         desc: tr('ورشة تحرير نصوص إعلامية وأدبية وأكاديمية مع تصويب فوري — وإنتاج المشروع الختامي الذي تُقيّمه المدربة.', 'An editing workshop on media, literary and academic texts with instant correction — and producing the final project assessed by the trainer.') },
      ],
      note: tr(
        'كل جلسة تبدأ بمراجعة التطبيق السابق وتنتهي بتمرين على نص حقيقي — التعلّم عملي من اللحظة الأولى.',
        'Every session opens by reviewing the last exercise and closes with practice on a real text — learning is hands-on from the very first minute.',
      ),
    },
  ],

  trainers: [
    {
      img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam'), title: tr('إعلامية ومختصة تحرير لغوي ومدققة لغة', 'Broadcaster, language editor and proofreader'),
      bio: tr(
        'معدّة ومقدّمة برامج فضائية وإذاعية معتمدة. محررة ومدققة لغوية في مجمع اللغة العربية الأردني. حاصلة على بكالوريوس اللغة العربية بتقدير جيد جداً من جامعة اليرموك والمركز الثاني عربياً لأفضل إنتاج إعلامي.',
        'An accredited producer and presenter of TV and radio programmes, and an editor and proofreader at the Jordan Academy of Arabic. She holds a BA in Arabic (Very Good) from Yarmouk University and won second place in the Arab world for best media production.',
      ),
      badges: [
        { label: tr('مجمع اللغة العربية — محررة', 'Editor — Jordan Academy of Arabic'), type: 'qual'    },
        { label: tr('+10 سنوات خبرة', '10+ years of experience'),                     type: 'achieve' },
        { label: tr('مدرّبة معتمدة', 'Accredited trainer'),                            type: 'cert'    },
      ],
    },
  ],
});

export default function CourseArabicLanguagePage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('تمكين اللغة العربية وفنون التحرير اللغوي', 'Arabic Language Mastery & the Art of Editing'),
    description: tr(
      'دورة مباشرة عن بُعد مع رنا العزام. إتقان النحو والصرف والإملاء وفنون التحرير. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
      'A live remote course with Rana Al-Azzam. Master Arabic grammar, morphology, spelling and editing. Wajeez-accredited certificate — Kaseet Academy.',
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
