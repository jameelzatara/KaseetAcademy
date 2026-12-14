/**
 * CourseVoiceoverPage — أساسيات التعليق والأداء الصوتي
 * غلاف رفيع — كل المنطق في CoursePageLayout
 */

import { useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import { AudioLines, Volume2, SlidersHorizontal, Mic, Sparkles, Briefcase, AudioWaveform, Award } from 'lucide-react';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCoursePricing } from '../hooks/useCoursePricing';
import { useLang } from '@/i18n/LanguageContext';

import ayaImg    from '@assets/optimized/auto/اية_القماز_1786367975413.webp';
import yaqoutImg from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1786367971950.webp';
import yasar     from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import rana      from '@assets/optimized/trainer-rana-900.webp';
import omar      from '@assets/trainer-omar_1785428945248.jpg';
import heroCover from '@assets/optimized/voiceover-cover-900.webp';

const ACCENT_INK = 'var(--ka-teal-text, #3E5A80)'; // page accent (teal) as text, follows the theme

type Tr = ReturnType<typeof useLang>['tr'];

const buildConfig = (tr: Tr): CoursePageLayoutProps => ({
  courseSlug: 'voiceover',
  accent: 'teal',
  title: tr('أساسيات التعليق والأداء الصوتي', 'Voice-over & Voice Performance Fundamentals'),
  categoryBadge: tr('أساسيات التعليق', 'Voice-over fundamentals'),
  levelBadge: tr('مبتدئ لمتوسط', 'Beginner to intermediate'),
  description: tr(
    'البرنامج التأسيسي الشامل لتعليق الصوت: من بناء الصوت وتطوير النطق إلى إنتاج ديمو صوتي احترافي في استوديوهات كاسيت.',
    'The complete foundation programme in voice-over: from building your voice and refining your diction to producing a professional voice demo in the Kaseet studios.',
  ),
  heroImage: heroCover,
  heroImagePosition: '50% 78%',
  showBackLink: true,
  installmentStyle: 'green',

  modes: [
    {
      key: 'onsite',
      label: tr('حضوري', 'In-person'),
      icon: 'map-pin',
      platform: tr('استوديو كاسيت', 'Kaseet Studio'),
      price: '216',
      currency: 'JOD',
      cohortFilter: 'onsite',
      badgeSeats: tr('10 مقاعد حضوري', '10 in-person seats'),
      badgeMeetings: tr('8 محاضرات', '8 sessions'),
      badgeHours: tr('16 ساعة', '16 hours'),
      brochure: { href: '/brochures/voiceover-inperson.pdf', label: tr('بروشور الحضوري', 'In-person brochure'), style: 'gold' },
      waPhone: '962790234483',
      waMessage: tr(
        'السلام عليكم، أرغب في التسجيل في دورة أساسيات التعليق والأداء الصوتي (حضوري)',
        "Hello, I'd like to enrol in the Voice-over & Voice Performance Fundamentals course (in-person)",
      ),
      accentStyle: 'gold',
      currencyNote: tr(
        'يُحصَّل ما يعادله بالدولار · قد يضيف بنكك 2–3% عمولة تحويل',
        'Charged as the USD equivalent · your bank may add a 2–3% conversion fee',
      ),
    },
    {
      key: 'live',
      label: tr('مباشر عن بُعد', 'Live remote'),
      icon: 'wifi',
      platform: 'Google Meet',
      price: '150',
      currency: '$',
      cohortFilter: 'live',
      badgeSeats: tr('10 مقاعد عن بُعد', '10 live remote seats'),
      badgeMeetings: tr('6 محاضرات', '6 sessions'),
      badgeHours: tr('12 ساعة', '12 hours'),
      brochure: { href: '/brochures/voiceover-online.pdf', label: tr('بروشور المباشر عن بُعد', 'Live remote brochure'), style: 'teal' },
      waPhone: '962771052222',
      waMessage: tr(
        'السلام عليكم، أرغب في التسجيل في دورة أساسيات التعليق والأداء الصوتي (مباشر عن بُعد)',
        "Hello, I'd like to enrol in the Voice-over & Voice Performance Fundamentals course (Live remote)",
      ),
      accentStyle: 'teal',
    },
  ],
  defaultModeKey: 'onsite',

  heroTrainers: [
    { img: rana,  name: tr('رنا العزام', 'Rana Al-Azzam') },
    { img: yasar, name: tr('يسار عبده', 'Yasar Abdo') },
    { img: omar,  name: tr('عمر الدرابكة', 'Omar Al-Darabkeh') },
  ],

  shareTitle: tr('أساسيات التعليق والأداء الصوتي — كاسيت أكاديمي', 'Voice-over & Voice Performance Fundamentals — Kaseet Academy'),
  shareDescription: tr(
    'البرنامج التأسيسي الشامل لتعليق الصوت مع يسار عبده ورنا العزام وعمر الدرابكة',
    'The complete voice-over foundation programme with Yasar Abdo, Rana Al-Azzam and Omar Al-Darabkeh',
  ),

  programDescription: tr(
    'يمنحك هذا البرنامج التأسيسيّ أساساً صوتيّاً راسخاً: من ضبط المخارج والتنفّس، إلى التحكّم في الطبقات والأداء الانفعالي، وصولاً إلى استوديو كاسيت حيث تُسجّل ديموك الصوتي الأول في بيئة احترافية حقيقية.',
    'This foundation programme gives you a solid vocal base: from precise articulation and breathing, to control of pitch and emotional delivery, all the way to the Kaseet studio, where you record your first voice demo in a real professional setting.',
  ),

  advisors: [
    { name: tr('آية القماز', 'Aya Al-Qammaz'),          role: tr('مستشارة التسجيل · حضوري', 'Enrolment advisor · In-person'),        img: ayaImg,    href: 'https://wa.me/962790234483' },
    { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة التسجيل · مباشر عن بُعد', 'Enrolment advisor · Live remote'), img: yaqoutImg, href: 'https://wa.me/962771052222' },
  ],

  goals: [
    { icon: <AudioLines size={20} strokeWidth={1.8} color={ACCENT_INK} />,        title: tr('ألوان التعليق الصوتي', 'Voice-over styles'),                  text: tr('إتقان جميع ألوان التعليق الصوتي: الإعلانات، الرد الآلي، الكتب الصوتية، الوثائقيات، الأخبار والدوبلاج.', 'Master every voice-over style: commercials, IVR, audiobooks, documentaries, news and dubbing.') },
    { icon: <Volume2 size={20} strokeWidth={1.8} color={ACCENT_INK} />,           title: tr('مخارج الحروف والنطق', 'Articulation & diction'),            text: tr('تحسين مخارج الحروف وضبط الأداء اللغوي والتخلص من عيوب النطق.', 'Sharpen your articulation, tighten your language and get rid of pronunciation habits.') },
    { icon: <SlidersHorizontal size={20} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('الطبقات الصوتية والإيقاع', 'Pitch, pace & rhythm'),          text: tr('التحكم بالطبقات الصوتية والإيقاع والنَفَس واكتساب مرونة صوتية كاملة.', 'Control pitch, pace and breath, and gain full vocal flexibility.') },
    { icon: <Mic size={20} strokeWidth={1.8} color={ACCENT_INK} />,               title: tr('كسر رهبة الميكروفون', 'Beat mic fright'),                   text: tr('التأقلم الكامل مع البيئة الصوتية الاحترافية والعمل بثقة تامة.', 'Feel completely at home in a professional studio and work with full confidence.') },
    { icon: <Sparkles size={20} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('الثقة والحضور الصوتي', 'Confidence & vocal presence'),      text: tr('بناء شخصية صوتية قوية تعكس الاحترافية أمام العملاء وشركات الإنتاج.', 'Build a strong vocal identity that signals professionalism to clients and production houses.') },
    { icon: <Briefcase size={20} strokeWidth={1.8} color={ACCENT_INK} />,         title: tr('التواصل المهني', 'Professional communication'),            text: tr('فهم سوق العمل الصوتي والتفاعل مع التوجيهات الإخراجية بكفاءة.', 'Understand the voice market and respond to direction efficiently.') },
  ],

  outcomes: [
    { icon: <AudioWaveform size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('تسجيلات استوديو عالية الجودة', 'High-quality studio recordings'),       text: tr('عيّنات صوتية احترافية مسجّلة بأحدث اللاقطات داخل استوديوهات كاسيت الفعلية.', 'Professional voice samples recorded on top-tier microphones inside the actual Kaseet studios.') },
    { icon: <Mic  size={22} strokeWidth={1.8} color={ACCENT_INK} />,          title: tr('ديمو صوتي احترافي (Voice Demo CV)', 'Professional Voice Demo CV'), text: tr('ملفّ صوتي متكامل مُهندَس بأحدث المؤثّرات، يستعرض خامات صوتك في مختلف ألوان التعليق.', 'A fully engineered audio showcase that presents the range of your voice across different voice-over styles.') },
    { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />,         title: tr('شهادة معتمدة رسمياً', 'Officially accredited certificate'),       text: tr('شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.', 'A certificate of completion accredited by Wajeez, the largest audio platform in the Middle East.') },
  ],

  // Real Google reviews that name this course or its trainers (see data/testimonials.json).
  reviewIds: ['abeer', 'sahar', 'yazan'],
  compactPage: true,

  // Live remote: same demo and certificate, recorded from the student's home studio and reviewed by the trainer.
  bookingHelp: {
    onsite: {
      pay: tr('احجز مقعدك بـ50 ديناراً، والباقي على دفعات خلال الدورة.', 'Hold your seat with 50 JOD; the rest in instalments during the course.'),
      faq: [
        { q: tr('هل تناسبني الدورة إذا لم تكن لديّ أي خبرة؟', 'Is the course right for me if I have no experience?'), a: tr('نعم، صُمّمت الأساسيات لتبدأ معك من الصفر.', 'Yes. The basics course is built to start with you from zero.') },
        { q: tr('هل أحتاج إلى معدّات خاصة؟', 'Do I need any special equipment?'), a: tr('لا، تتدرّب وتسجّل على معدّات استوديو كاسيت.', 'No. You train and record on the Kaseet studio equipment.') },
        { q: tr('هل يمكن التقسيط؟', 'Can I pay in instalments?'), a: tr('نعم. تحجز بـ50 ديناراً، والباقي على دفعات خلال الدورة.', 'Yes. Book with 50 JOD and pay the rest in instalments during the course.') },
        { q: tr('ماذا لو فاتتني محاضرة؟', 'What if I miss a session?'), a: tr('تصلك مسجّلة بعد انتهائها، أو تعوّضها مع دفعة أخرى.', 'You get the recording after it ends, or you make it up with another cohort.') },
        { q: tr('هل أستردّ المبلغ إذا غيّرت رأيي قبل بدء الدورة؟', 'Can I get a refund if I change my mind before it starts?'), a: tr('يعود لك المبلغ كاملاً، حتى العربون.', 'You get your money back in full, deposit included.') },
        { q: tr('ماذا لو لم يناسبني موعد الدفعة؟', 'What if the cohort dates don’t suit me?'), a: tr('ننقل مقعدك إلى الدفعة التالية مجاناً. فقط أخبرنا قبلها بـ48 ساعة.', 'We move your seat to the next cohort for free. Just tell us 48 hours before it starts.') },
        { q: tr('ماذا أحصل عليه في نهاية الدورة؟', 'What do I get at the end of the course?'), a: tr('ديمو صوتي من استوديو كاسيت، وشهادة معتمدة من وجيز.', 'A voice demo recorded in the Kaseet studio, and a Wajeez-accredited certificate.') },
      ],
    },
    live: {
      pay: tr('ادفع نصف المبلغ اليوم، والنصف الثاني لاحقاً.', 'Pay half today and the other half later.'),
      faq: [
        { q: tr('هل تناسبني الدورة إذا لم تكن لديّ أي خبرة؟', 'Is the course right for me if I have no experience?'), a: tr('نعم، صُمّمت الأساسيات لتبدأ معك من الصفر.', 'Yes. The basics course is built to start with you from zero.') },
        { q: tr('ماذا أحتاج من معدّات لأحضر الدورة أونلاين؟', 'What equipment do I need to take the course online?'), a: tr('لا تحتاج إلى معدّات احترافية للبدء: هاتف بكاميرا وميكروفون، واتصال إنترنت ثابت يكفيان. وأي تجهيزات إضافية نخبرك بها في أول لقاء.', 'You don’t need professional gear to start: a phone with a camera and microphone and a stable internet connection are enough. We’ll tell you about anything extra in the first session.') },
        { q: tr('هل يمكن التقسيط؟', 'Can I pay in instalments?'), a: tr('نعم. نصف المبلغ اليوم من الموقع، والنصف الثاني لاحقاً.', 'Yes. Half today on the site, and the other half later.') },
        { q: tr('ماذا لو فاتني أحد اللقاءات؟', 'What if I miss a session?'), a: tr('كل لقاء مسجّل، ترجع إليه متى شئت.', 'Every session is recorded, so you can go back to it any time.') },
        { q: tr('هل أستردّ المبلغ إذا غيّرت رأيي قبل بدء الدورة؟', 'Can I get a refund if I change my mind before it starts?'), a: tr('يعود لك المبلغ كاملاً.', 'You get your money back in full.') },
        { q: tr('ماذا أحصل عليه في نهاية الدورة؟', 'What do I get at the end of the course?'), a: tr('ديمو صوتي من استوديوك المنزلي، والشهادة نفسها المعتمدة من وجيز.', 'A voice demo from your home studio, and the same Wajeez-accredited certificate.') },
      ],
    },
  },

  modeContent: {
    live: {
      outcomes: [
        { icon: <Mic size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('ديمو صوتي احترافي، حتى لو أونلاين', 'A professional voice demo, even online'), text: tr('تسجّله من استوديوك المنزلي اللي بتجهّزه بالدورة، ومدرّبك يراجعه ويعطيك ملاحظات، وتطلع بملف صوتي (Voice Demo CV) يستعرض خامات صوتك في ألوان التعليق المختلفة.', 'You record it in the home studio you set up during the course, your trainer reviews it with feedback, and you leave with a Voice Demo CV showing your range across voice-over styles.') },
        { icon: <AudioLines size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('استوديو منزلي جاهز', 'A home studio that works'), text: tr('تتعلّم تجهّز بيئة تسجيل احترافية في بيتك وتضبط إعداداتها، فتقدر تسجّل وتشتغل من مكانك.', 'You learn to set up and tune a professional recording space at home, so you can record and work from where you are.') },
        { icon: <Award size={22} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('شهادة معتمدة رسمياً', 'Officially accredited certificate'), text: tr('شهادة إتمام البرنامج، معتمدة من تطبيق وجيز، أكبر منصة صوتية في الشرق الأوسط.', 'A certificate of completion accredited by Wajeez, the largest audio platform in the Middle East.') },
      ],
      graduationProject: {
        title: tr('مشروع التخرّج · ديمو صوتي من استوديوك المنزلي', 'Graduation project · a voice demo from your home studio'),
        intro: tr(
          'بعد إتمام المحاضرات، تنتقل إلى مرحلة الإنتاج: <strong style="color:var(--ka-ink,#18202F)">تُسجّل Voice Demo CV كاملاً من استوديوك المنزلي الذي أعددته خلال الدورة، مع مراجعة وتغذية راجعة مباشرة من المدرب. ونرسل لك خطوات التسجيل خطوة بخطوة.</strong>',
          'After the sessions, you move into production: <strong style="color:var(--ka-ink,#18202F)">you record a complete Voice Demo CV in the home studio you set up during the course, with direct review and feedback from your trainer.</strong>',
        ),
        sessions: [
          { num: '1', title: tr('مرحلة التحضير والتسجيل', 'Preparation and recording'), body: tr('تُطبّق كل ما تعلّمته من أداء صوتي وتقنيات تسجيل، وتسجّل نصوصك في بيئتك المنزلية المُجهّزة.', 'You apply everything you learned about performance and recording technique and record your scripts in your own set-up.') },
          { num: '2', title: tr('مرحلة المراجعة والتسليم', 'Review and delivery'), body: tr('يُراجع المدرب تسجيلك ويُقدّم تغذية راجعة مفصّلة، وتحصل على Voice Demo CV جاهز لسوق العمل.', 'Your trainer reviews your recording with detailed feedback, and you leave with a market-ready Voice Demo CV.') },
        ],
        finalOutput: tr(
          'Voice Demo CV يمثّل هويتك الصوتية الاحترافية + شهادة معتمدة من وجيز وكاسيت.',
          'A Voice Demo CV that captures your professional vocal identity + a certificate accredited by Wajeez and Kaseet.',
        ),
      },
    },
  },

  graduationProject: {
    intro: tr(
      'بعد إتمام محاضرات الدورة، تبدأ مرحلة الإنتاج الفعلي: <strong style="color:var(--ka-ink,#18202F)">تحجز الاستوديو ثلاث جلسات، كلّ جلسة ساعة واحدة، بإشراف مهندس الصوت.</strong>',
      'Once the sessions are done, real production begins: <strong style="color:var(--ka-ink,#18202F)">you book the studio for three one-hour sessions, supervised by a sound engineer.</strong>',
    ),
    sessions: [
      { num: '1+2', title: tr('الجلسة الأولى والثانية — التمرين على نصوصك', 'Sessions 1 & 2 — rehearsing your scripts'), body: tr('تتمرّن على المايك في بيئة تسجيل حقيقية، ويُصحَّح أداؤك جملةً بجملة، عبر ألوان التعليق التي درستها: الإعلان، والوثائقي، والسرد، والرد الآلي.', 'You practise on the mic in a real recording environment, with your delivery corrected line by line across the styles you studied: commercials, documentary, narration and IVR.') },
      { num: '3',   title: tr('الجلسة الثالثة — تسجيل مشروعك', 'Session 3 — recording your project'),              body: tr('جلسة تسجيل احترافية تُنتج فيها عملك النهائي، شاملاً كلّ الألوان الصوتية التي تدرّبت عليها.', 'A professional recording session where you produce your final piece, covering every style you trained in.') },
    ],
    finalOutput: tr(
      'ديمو صوتي احترافي (Voice Demo CV) منتَج بيد مهندس صوت متخصّص، بعد الهندسة والمكساج والماسترنج — جاهز لإرساله إلى العملاء وشركات الإنتاج.',
      'A professional Voice Demo CV produced by a specialist sound engineer — edited, mixed and mastered, ready to send to clients and production houses.',
    ),
  },

  curriculumModes: [
    {
      key: 'onsite',
      label: tr('حضوري', 'In-person'),
      icon: 'map-pin',
      accentStyle: 'gold',
      lectures: [
        { title: tr('الصوت وأساسيات الأداء', 'Voice and performance basics'),             desc: tr('فهم الصوت، خصائصه، وكيفية استخدامه في الأداء الصوتي.', 'Understanding the voice, its qualities, and how to use it in performance.') },
        { title: tr('التنفّس والتحكم بالصوت', 'Breathing and vocal control'),             desc: tr('تدريب عملي على التنفّس، دعم الصوت، والتحكم في النبرة والإيقاع.', 'Hands-on breathing practice, vocal support, and control of tone and pace.') },
        { title: tr('أعضاء النطق ومخارج الحروف', 'Speech organs and articulation'),       desc: tr('التعرّف إلى أعضاء النطق، وضبط المخارج والوضوح أثناء الأداء.', 'Getting to know the speech organs and sharpening articulation and clarity in performance.') },
        { title: tr('الاستماع والنقد السمعي', 'Listening and critical feedback'),         desc: tr('تطوير القدرة على الاستماع، تحليل الأداء، واكتشاف نقاط القوة ومجالات التطوير.', 'Training your ear to analyse a performance and spot strengths and areas to improve.') },
        { title: tr('اللغة العربية للمعلّق الصوتي', 'Arabic for voice artists'),           desc: tr('النطق السليم، التشكيل، سلامة القراءة، والتعامل مع النصوص الصوتية.', 'Correct pronunciation, vowel marks, accurate reading and handling voice scripts.') },
        { title: tr('التعبير والأداء الصوتي', 'Expression and voice performance'),        desc: tr('التحكم في المشاعر، النبرة، الإيقاع، والوقفات بما يخدم المعنى.', 'Controlling emotion, tone, pace and pauses to serve the meaning.') },
        { title: tr('ألوان التعليق الصوتي', 'Voice-over styles'),                         desc: tr('التدريب العملي على الإعلان، والوثائقي، والسرد، والأنماط المختلفة للأداء الصوتي.', 'Hands-on practice in commercials, documentary, narration and other performance styles.') },
        { title: tr('التطبيق المهني والانطلاق', 'Professional practice and launch'),      desc: tr('تطبيق متكامل على نصوص حقيقية، وتوجيهات عملية للاستعداد لسوق العمل وبناء الملف الصوتي.', 'Full practice on real scripts, plus practical guidance for entering the market and building your voice portfolio.') },
      ],
      note: tr(
        'التطبيق العملي في الاستوديو يبدأ مبكرًا ويستمر طوال البرنامج، مع الانتقال التدريجي بين مهارات الأداء وألوان التعليق الصوتي.',
        'Hands-on studio work starts early and continues throughout, moving step by step between performance skills and voice-over styles.',
      ),
    },
    {
      key: 'live',
      label: tr('مباشر عن بُعد', 'Live remote'),
      icon: 'wifi',
      accentStyle: 'teal',
      lectures: [
        { title: tr('الاستوديو المنزلي والمعدات', 'Home studio and equipment'),               desc: tr('التعرّف إلى بيئة التسجيل المنزلية، اختيار المعدات المناسبة، وضبط إعدادات التسجيل.', 'Setting up a home recording space, choosing the right gear and dialling in your recording settings.') },
        { title: tr('أساسيات الصوت والتنفس', 'Voice and breathing basics'),                   desc: tr('فهم الصوت، التحكم في التنفّس، ودعم الأداء الصوتي.', 'Understanding your voice, controlling your breath and supporting your delivery.') },
        { title: tr('النطق ومخارج الحروف', 'Diction and articulation'),                       desc: tr('تطوير وضوح النطق، ضبط المخارج، وتحسين سلامة الأداء.', 'Improving clarity, sharpening articulation and making your delivery cleaner.') },
        { title: tr('اللغة العربية للمعلّق الصوتي', 'Arabic for voice artists'),               desc: tr('سلامة القراءة، التشكيل، التعامل مع النص، ومهارات الأداء اللغوي.', 'Accurate reading, vowel marks, working with scripts and language performance skills.') },
        { title: tr('التعبير والأداء الصوتي', 'Expression and voice performance'),            desc: tr('التحكم في النبرة، الإيقاع، الوقفات، والانفعالات بما يخدم المعنى.', 'Controlling tone, pace, pauses and emotion to serve the meaning.') },
        { title: tr('التطبيق الصوتي والاستعداد المهني', 'Voice practice and career readiness'), desc: tr('تطوير الأداء من خلال نصوص متنوعة، والتطبيق على ألوان التعليق الصوتي المختلفة، مع توجيه عملي للاستعداد لسوق العمل.', 'Developing your delivery across varied scripts and voice-over styles, with practical guidance for entering the market.') },
      ],
      note: tr(
        'التطبيق العملي يبدأ مبكرًا ويستمر طوال البرنامج — بعد تأسيس مهارات الصوت والاستوديو، يبدأ التدريب العملي على نصوص وألوان مختلفة من التعليق الصوتي، ويتطور الأداء تدريجيًا مع كل لقاء.',
        'Hands-on practice starts early and runs throughout — once your voice and studio basics are in place, you work on a range of scripts and voice-over styles, improving with every session.',
      ),
      gradNote: tr(
        'مشروع التخرّج: 3 جلسات إنتاج مباشرة مع مهندس الصوت، لتنفيذ تطبيقات صوتية حقيقية وإخراج ملفات جاهزة للاستخدام المهني — تمامًا كما في التدريب الحضوري، ولكن عن بُعد.',
        'Graduation project: 3 live production sessions with a sound engineer to record real work and deliver files ready for professional use — just like the in-person course, but remote.',
      ),
    },
  ],

  trainers: [
    {
      img: yasar, href: '/trainers/yasar-abdo', name: tr('يسار عبده', 'Yasar Abdo'), title: tr('مدربة إعلامية وخبيرة تعليق صوتي', 'Media trainer and voice-over expert'),
      bio: tr(
        'مدربة معتمدة لدى الأمم المتحدة والمؤسسات الوطنية، بخبرة تزيد على عشرين عاماً في الإعلام والتعليق الصوتي والتدريب المهني. تحمل درجة البكالوريوس في اللغة الإنجليزية وعلم الأصوات (Phonetics)، ودرجة الماجستير في حقوق الإنسان والتنمية البشرية. خبرتها تشمل الدبلجة، الأخبار، الأفلام الوثائقية، الكتب الصوتية، والتعليق الصوتي الإعلاني.',
        'A trainer accredited by the United Nations and national institutions, with more than twenty years in media, voice-over and professional training. She holds a BA in English and Phonetics and an MA in Human Rights and Human Development. Her work spans dubbing, news, documentaries, audiobooks and commercial voice-over.',
      ),
      badges: [
        { label: tr('+5,000 طالب مدرَّب', '5,000+ students trained'),      type: 'achieve' },
        { label: tr('خبرة +20 سنة', '20+ years of experience'),             type: 'achieve' },
        { label: tr('معتمدة لدى الأمم المتحدة', 'UN-accredited trainer'),   type: 'cert'    },
      ],
    },
    {
      img: rana, href: '/trainers/rana-azzam', name: tr('رنا العزام', 'Rana Al-Azzam'), title: tr('إعلامية ومدربة أداء ومختصة بالتحرير اللغوي', 'Broadcaster, performance coach and language editor'),
      bio: tr(
        'الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلامي حول المرأة العربية.',
        'Broadcaster Rana Al-Azzam is an accredited producer and presenter of TV, radio and podcast programmes. She has worked with leading media outlets including Roya TV, Saad TV and Hayat FM, and spent years as an editor and proofreader at the Arabic Language Academy and a presenter on its radio station. She has run specialist training for media students at the University of Petra and for major government bodies, and won an award for best media production on Arab women.',
      ),
      badges: [
        { label: tr('قنوات فضائية وإذاعات', 'TV and radio'),                       type: 'qual'    },
        { label: tr('جوائز إعلامية', 'Media awards'),                              type: 'achieve' },
        { label: tr('بكالوريوس لغة عربية — اليرموك', 'BA Arabic — Yarmouk University'), type: 'qual'    },
      ],
    },
    {
      img: omar, href: '/trainers/omar-darabkeh', name: tr('عمر الدرابكة', 'Omar Al-Darabkeh'), title: tr('معلق صوتي محترف ومدرب أداء وإلقاء', 'Professional voice artist and delivery coach'),
      bio: tr(
        'معلق صوتي محترف ومدرب أداء وإلقاء. سجّل بصوته مئات الأفلام الوثائقية والإعلانات التجارية لكبرى الشركات والمؤسسات الإعلامية في الخليج والشرق الأوسط. حاصل على دبلوم الإعلام من الأكاديمية العالمية للفنون والإبداع بفلوريدا، ويمتلك خبرة واسعة في التدريب الصوتي والتمكين اللغوي تتجاوز 12 عاماً.',
        'A professional voice artist and performance and delivery coach. He has voiced hundreds of documentaries and commercials for major companies and media organisations across the Gulf and the Middle East. He holds a diploma in media from the International Academy of Arts and Creativity in Florida and has more than 12 years of experience in voice and language training.',
      ),
      badges: [
        { label: tr('مئات الأعمال المسجلة', 'Hundreds of recorded works'), type: 'achieve' },
        { label: tr('خبرة +12 سنة', '12+ years of experience'),          type: 'achieve' },
        { label: tr('دبلوم إعلام — فلوريدا', 'Media diploma — Florida'), type: 'qual'    },
      ],
    },
  ],
});

export default function CourseVoiceoverPage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('أساسيات التعليق والأداء الصوتي', 'Voice-over & Voice Performance Fundamentals'),
    description: tr(
      'البرنامج التأسيسي الشامل لتعليق الصوت مع يسار عبده ورنا العزام وعمر الدرابكة. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
      'The complete voice-over foundation programme with Yasar Abdo, Rana Al-Azzam and Omar Al-Darabkeh. Wajeez-accredited certificate — Kaseet Academy.',
    ),
  });
  const config = useMemo(() => buildConfig(tr), [tr]);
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
  return <CoursePageLayout {...dynamicConfig} inClass={IN_CLASS} />;
}

/* Two real moments from the course's studio sessions with Yasar (Kaseet Instagram, co-posted with her). */
const IN_CLASS: NonNullable<CoursePageLayoutProps['inClass']> = {
  title: ['هيك شكل المحاضرة… من داخل الاستوديو.', 'This is what a lesson looks like… from inside the studio.'],
  text: ['مش شرح على لوح. تمارين حقيقية على المايك مع المدرّبة يسار عبده: مخارج الحروف، والتنقّل بين طبقات الأداء.', 'Not a whiteboard lecture. Real drills at the mic with trainer Yasar Abdo: articulation, and moving between performance layers.'],
  tag: ['من تدريبات دورة التعليق الصوتي', 'From the voice-over course drills'],
  reels: [
    { label: ['جملة وحدة بطبقتين: دوبلاج ثم وثائقي', 'One line, two layers: dubbing, then documentary'],
      reel: { code: 'Dg0p-qdI1H3', kind: ['تحدٍّ بالاستوديو', 'Studio challenge'], title: ['جملة وحدة بطبقتين', 'One line, two layers'], who: ['طالبة في كاسيت', 'Kaseet student'], course: ['أساسيات التعليق الصوتي · مجموعة 530', 'Voice-over basics · group 530'], dur: 0 } },
    { label: ['مخارج الحروف… حتى مع السرعة', 'Clear articulation… even at speed'],
      reel: { code: 'DePvDGSMrro', kind: ['تمرين دوبلاج', 'Dubbing drill'], title: ['أهمية مخارج الحروف حتى مع السرعة', 'Articulation, even at speed'], who: ['طالبات في كاسيت', 'Kaseet students'], course: ['دورة التعليق الصوتي', 'Voice-over course'], dur: 0 } },
  ],
};
