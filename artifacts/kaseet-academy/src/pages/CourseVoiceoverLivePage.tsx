/**
 * CourseVoiceoverLivePage — دورة التعليق والأداء الصوتي (مباشر تفاعلي)
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { useMemo } from 'react';
import { AudioLines, Volume2, SlidersHorizontal, Mic, Sparkles, Briefcase, AudioWaveform, Award } from 'lucide-react';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';

import heroCover from '@assets/optimized/voiceover-cover-900.webp';
import omarImg   from '@assets/trainer-omar_1785428945248.jpg';
import ranaImg   from '@assets/optimized/trainer-rana-900.webp';
import yaqoutImg from '@assets/optimized/yaqout-400.webp';

const ACCENT_INK = 'var(--ka-teal-text, #3E5A80)'; // page accent (teal) as text, follows the theme

type Tr = ReturnType<typeof useLang>['tr'];

const buildConfig = (tr: Tr): CoursePageLayoutProps => ({
  courseSlug: 'voiceover',
  accent: 'teal',
  title: tr('دورة التعليق والأداء الصوتي — مباشر عن بُعد', 'Voice-over & Voice Performance — Live remote'),
  categoryBadge: tr('التعليق الصوتي — مباشر عن بُعد', 'Voice-over — live remote'),
  description: tr(
    'البرنامج التطبيقي لتعليق الصوت عبر بث مباشر تفاعلي: من تجهيز الاستوديو المنزلي إلى إنتاج ديمو صوتي احترافي جاهز لسوق العمل.',
    'A hands-on voice-over programme delivered as live, interactive remote sessions: from setting up your home studio to producing a professional, market-ready voice demo.',
  ),
  heroImage: heroCover,
  heroImagePosition: 'top center',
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
      badgeSeats: tr('13 مقعداً', '13 seats'),
      badgeMeetings: tr('6 محاضرات', '6 sessions'),
      badgeHours: tr('12 ساعة تدريبية', '12 training hours'),
      brochure: { href: '/brochures/voiceover-online.pdf', label: tr('بروشور المباشر عن بُعد', 'Live remote brochure'), style: 'teal' },
      waPhone: '962771052222',
      waMessage: tr(
        'السلام عليكم، أرغب في التسجيل في دورة التعليق والأداء الصوتي (مباشر عن بُعد)',
        "Hello, I'd like to enrol in the Voice-over & Voice Performance course (Live remote)",
      ),
      accentStyle: 'teal',
    },
  ],

  heroTrainers: [
    { img: omarImg, name: tr('عمر الدرابكة', 'Omar Al-Darabkeh') },
    { img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam') },
  ],

  shareTitle: tr('دورة التعليق والأداء الصوتي (مباشر عن بُعد) — كاسيت أكاديمي', 'Voice-over & Voice Performance (Live remote) — Kaseet Academy'),
  shareDescription: tr(
    'البرنامج التطبيقي لتعليق الصوت عبر بث مباشر تفاعلي مع عمر الدرابكة ورنا العزام',
    'A hands-on voice-over programme in live remote sessions with Omar Al-Darabkeh and Rana Al-Azzam',
  ),

  programDescription: tr(
    'برنامج متكامل يُعلّمك تجهيز الاستوديو المنزلي الاحترافي وبناء أساسك الصوتي، مع التدريب المكثّف على ألوان التعليق المختلفة — حتى تصل إلى إنتاج Voice Demo CV جاهز لسوق العمل، كل ذلك عبر جلسات بث مباشر تفاعلي.',
    'A complete programme that teaches you to set up a professional home studio and build your vocal foundation, with intensive practice across voice-over styles — all the way to a market-ready Voice Demo CV, delivered entirely through live interactive sessions.',
  ),

  advisors: [
    { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة التسجيل · مباشر عن بُعد', 'Enrolment advisor · Live remote'), img: yaqoutImg, href: 'https://wa.me/962771052222' },
  ],

  goals: [
    { icon: <AudioLines size={22} strokeWidth={1.8} color={ACCENT_INK} />,        title: tr('الاستوديو المنزلي', 'Your home studio'),                   text: tr('تجهيز بيئة تسجيل احترافية في المنزل دون ميزانية ضخمة: اختيار الميكروفون، العزل الصوتي، وبرامج التسجيل.', 'Set up a professional recording space at home without a big budget: choosing a mic, acoustic treatment and recording software.') },
    { icon: <Volume2 size={22} strokeWidth={1.8} color={ACCENT_INK} />,           title: tr('أساسيات الصوت والتنفس', 'Voice and breathing basics'),     text: tr('تأسيس مهاري شامل: مناطق الرنين، التنفس الحجابي وإدارة النَفَس أثناء التسجيل.', 'A thorough skills foundation: resonance zones, diaphragmatic breathing and breath management while recording.') },
    { icon: <SlidersHorizontal size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('النطق ومخارج الحروف', 'Diction and articulation'),         text: tr('تشريح عملي على النطق السليم لكل حرف عربي — مخارج الحروف الـ28 والتخلص من النطق الرخو.', 'A practical breakdown of correct pronunciation for every Arabic letter — all 28 points of articulation, and no more lazy diction.') },
    { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />,               title: tr('اللغة العربية للمعلّق', 'Arabic for voice artists'),       text: tr('قواعد تطبيقية: الهمزات والمدود، فن الوقف والابتداء، ومنهجية التحرير اللغوي قبل التسجيل.', 'Applied rules: hamzas and long vowels, where to pause and resume, and a method for editing scripts before you record.') },
    { icon: <Sparkles size={22} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('التلوين الانفعالي', 'Emotional colour'),                   text: tr('أداء صادق يستحضر العاطفة دون تمثيل مصطنع: شجرة المشاعر وترميز النص عاطفياً.', 'Honest delivery that carries real emotion without overacting: the emotion tree and emotional script mark-up.') },
    { icon: <Briefcase size={22} strokeWidth={1.8} color={ACCENT_INK} />,         title: tr('التطبيق والانطلاق في السوق', 'Practice and market launch'), text: tr('إنتاج Voice Demo CV وبناء الهوية الصوتية الشخصية وخطة الـ100 يوم الأولى.', 'Produce your Voice Demo CV, define your vocal identity and plan your first 100 days.') },
  ],

  outcomes: [
    { icon: <AudioWaveform size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('ملف صوتي احترافي (Voice Demo CV)', 'Professional Voice Demo CV'), text: tr('ملف صوتي متكامل مُهندَس بأحدث المؤثّرات، يستعرض خامات صوتك في مختلف ألوان التعليق.', 'A fully engineered audio showcase that presents the range of your voice across different voice-over styles.') },
    { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />,           title: tr('هوية صوتية متميزة', 'A distinctive vocal identity'),             text: tr('تحديد بصمتك الصوتية الشخصية وأسلوبك في الأداء الاحترافي وبناء ثقتك أمام الميكروفون.', 'Define your personal vocal signature and professional style, and build real confidence at the mic.') },
    { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />,         title: tr('شهادة معتمدة رسمياً', 'Officially accredited certificate'),       text: tr('شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.', 'A certificate of completion accredited by Wajeez, the largest audio platform in the Middle East.') },
  ],

  graduationProject: {
    intro: tr(
      'بعد إتمام المحاضرات، تنتقل إلى مرحلة الإنتاج: <strong style="color:var(--ka-ink,#18202F)">تُسجّل Voice Demo CV كاملاً من استوديوك المنزلي الذي أعددته خلال الدورة، مع مراجعة وتغذية راجعة مباشرة من المدرب.</strong>',
      'After the sessions, you move into production: <strong style="color:var(--ka-ink,#18202F)">you record a complete Voice Demo CV in the home studio you set up during the course, with direct review and feedback from your trainer.</strong>',
    ),
    sessions: [
      { num: '1', title: tr('مرحلة التحضير والتسجيل', 'Preparation and recording'), body: tr('تُطبّق كل ما تعلّمته من أداء صوتي وتقنيات تسجيل وتسجّل نصوصك في بيئتك المنزلية المُجهّزة.', 'You apply everything you learned about performance and recording technique and record your scripts in your own set-up.') },
      { num: '2', title: tr('مرحلة المراجعة والتسليم', 'Review and delivery'),       body: tr('يُراجع المدرب تسجيلك ويُقدّم تغذية راجعة مفصّلة، وتحصل على Voice Demo CV جاهز لسوق العمل.', 'Your trainer reviews your recording with detailed feedback, and you leave with a market-ready Voice Demo CV.') },
    ],
    finalOutput: tr(
      'Voice Demo CV يمثّل هويتك الصوتية الاحترافية + فرصة الانضمام لقاعدة بيانات كاسيت للمواهب الصوتية + شهادة معتمدة من وجيز وكاسيت.',
      'A Voice Demo CV that captures your professional vocal identity + a chance to join the Kaseet voice talent database + a certificate accredited by Wajeez and Kaseet.',
    ),
  },

  curriculumModes: [
    {
      key: 'live',
      label: tr('مباشر عن بُعد', 'Live remote'),
      icon: 'wifi',
      accentStyle: 'teal',
      lectures: [
        { title: tr('الاستوديو المنزلي والمعدات', 'Home studio and equipment'),             desc: tr('تجهيز بيئة تسجيل احترافية في المنزل دون ميزانية ضخمة، واختيار الميكروفون المناسب وبرامج التسجيل.', 'Building a professional recording space at home without a big budget, and choosing the right mic and recording software.') },
        { title: tr('أساسيات الصوت والتنفس', 'Voice and breathing basics'),                 desc: tr('تأسيس مهاري شامل: مناطق الرنين الصوتي ومعادن الصوت، التنفس الحجابي وإدارة النَفَس، وتطوير الحضور الصوتي.', 'A thorough foundation: resonance zones and vocal timbre, diaphragmatic breathing and breath management, and developing vocal presence.') },
        { title: tr('النطق ومخارج الحروف', 'Diction and articulation'),                     desc: tr('تشريح عملي وتدريب مكثّف على النطق السليم لكل حرف عربي، والتخلص من "الفم الكسول" والنطق الرخو.', 'A practical breakdown and intensive drills on correct pronunciation of every Arabic letter, fixing "lazy mouth" and slack diction.') },
        { title: tr('اللغة العربية والتحرير اللغوي', 'Arabic language and script editing'),  desc: tr('قواعد لغوية تطبيقية: الهمزات والتنوين والمدود، فن الوقف والابتداء، ومنهجية التحرير اللغوي قبل التسجيل.', 'Applied grammar: hamzas, nunation and long vowels, where to pause and resume, and a method for editing scripts before recording.') },
        { title: tr('التلوين الانفعالي والمشاعر', 'Emotional colour and feeling'),           desc: tr('أداء صادق يستحضر العاطفة دون تمثيل مصطنع: شجرة المشاعر، ترميز المشاعر داخل النص، والتحكم بكثافة العاطفة.', 'Honest delivery that carries real emotion without overacting: the emotion tree, marking emotion in the script and controlling its intensity.') },
        { title: tr('تطبيقات التعليق الصوتي', 'Voice-over applications'),                  desc: tr('ورشة تطبيقية: الإعلانات التجارية، الرد الآلي (IVR)، الكتب الصوتية، الوثائقيات والأخبار.', 'A practical workshop: commercials, IVR, audiobooks, documentaries and news.') },
      ],
      note: tr(
        'التطبيق العملي يبدأ مبكرًا ويستمر طوال البرنامج — بعد تأسيس مهارات الصوت والاستوديو، يبدأ التدريب الفعلي على نصوص وألوان مختلفة من التعليق الصوتي.',
        'Hands-on practice starts early and runs throughout — once your voice and studio basics are in place, real training begins on a range of scripts and voice-over styles.',
      ),
      gradNote: tr(
        '+ مشروع التخرّج: تسجّل Voice Demo CV من استوديوك المنزلي، ويراجعه المدرّب ويعطيك ملاحظات مفصّلة.',
        '+ Graduation project: you record a Voice Demo CV in your home studio, and your trainer reviews it with detailed feedback.',
      ),
    },
  ],

  trainers: [
    {
      img: omarImg, name: tr('عمر الدرابكة', 'Omar Al-Darabkeh'), title: tr('معلّق صوتي محترف ومدرب أداء وإلقاء', 'Professional voice artist and delivery coach'),
      bio: tr(
        'معلّق صوتي محترف سجّل بصوته مئات الأفلام الوثائقية والإعلانات لكبرى الشركات والمؤسسات الإعلامية في الخليج والشرق الأوسط. حاصل على دبلوم الإعلام من الأكاديمية العالمية للفنون والإبداع بفلوريدا.',
        'A professional voice artist who has voiced hundreds of documentaries and commercials for major companies and media organisations across the Gulf and the Middle East. He holds a diploma in media from the International Academy of Arts and Creativity in Florida.',
      ),
      badges: [
        { label: tr('خبرة +12 سنة', '12+ years of experience'),                  type: 'achieve' },
        { label: tr('مئات التسجيلات الاحترافية', 'Hundreds of pro recordings'), type: 'achieve' },
        { label: tr('دبلوم إعلام — فلوريدا', 'Media diploma — Florida'),         type: 'cert'    },
      ],
    },
    {
      img: ranaImg, name: tr('رنا العزام', 'Rana Al-Azzam'), title: tr('مدرّبة التعليق الصوتي واللغة العربية', 'Voice-over and Arabic language trainer'),
      bio: tr(
        'الإعلامية رنا العزام معدة ومقدمة برامج فضائية وإذاعية، ومحررة ومدققة لغوية في مجمع اللغة العربية الأردني. حاصلة على بكالوريوس اللغة العربية من جامعة اليرموك. تقدّم التدريب على اللغة العربية للمعلّق والتحرير اللغوي الاحترافي.',
        'Broadcaster Rana Al-Azzam produces and presents TV and radio programmes and works as an editor and proofreader at the Jordan Academy of Arabic. She holds a BA in Arabic from Yarmouk University and teaches Arabic for voice artists and professional script editing.',
      ),
      badges: [
        { label: tr('مجمع اللغة العربية', 'Jordan Academy of Arabic'),               type: 'qual'    },
        { label: tr('قنوات فضائية وإذاعات', 'TV and radio'),                       type: 'qual'    },
        { label: tr('بكالوريوس لغة عربية — اليرموك', 'BA Arabic — Yarmouk University'), type: 'qual'    },
      ],
    },
  ],
});

export default function CourseVoiceoverLivePage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('دورة التعليق والأداء الصوتي — مباشر عن بُعد', 'Voice-over & Voice Performance — Live remote'),
    description: tr(
      'البرنامج التطبيقي لتعليق الصوت عبر بث مباشر تفاعلي مع عمر الدرابكة ورنا العزام. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
      'A hands-on voice-over programme in live remote sessions with Omar Al-Darabkeh and Rana Al-Azzam. Wajeez-accredited certificate — Kaseet Academy.',
    ),
  });
  const config = useMemo(() => buildConfig(tr), [tr]);
  return <CoursePageLayout {...config} />;
}
