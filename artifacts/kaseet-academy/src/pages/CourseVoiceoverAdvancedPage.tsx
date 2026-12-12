import { useMemo } from 'react';
import { AudioLines, BriefcaseBusiness, Mic2, SlidersHorizontal } from 'lucide-react';
import CoursePageLayout, { type CoursePageLayoutProps } from '../components/CoursePageLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLang } from '@/i18n/LanguageContext';

import ayaImg from '@assets/optimized/auto/اية_القماز_1786367975413.webp';
import yaqoutImg from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1786367971950.webp';
import yasarImg from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import omarImg from '@assets/trainer-omar_1785428945248.jpg';
import heroCover from '@assets/optimized/voiceover-advanced-cover-1080.webp';

const ACCENT_INK = '#17796B'; // page accent (teal) as text on the always-light cream sections

type Tr = ReturnType<typeof useLang>['tr'];

const buildLectures = (tr: Tr) => [
  { title: tr('تلوين النبرة المتقدّم', 'Advanced tonal colour'), desc: tr('تنتقل بين النبرة الجادّة والدافئة والحماسية بقرار واعٍ، وتكرّر الأداء نفسه عند الإعادة.', 'Move between serious, warm and energetic tones by deliberate choice, and repeat the same read on every take.') },
  { title: tr('أداء الشخصيات', 'Character performance'), desc: tr('تبني صوتاً لكل شخصية وتحافظ على هويتها وأبعادها في الأداء.', 'Build a voice for each character and keep its identity and depth consistent throughout.') },
  { title: tr('الدوبلاج والتزامن', 'Dubbing and lip-sync'), desc: tr('تزامن الأداء مع الصورة في الدوبلاج بإحساس طبيعي لا مصطنع.', 'Sync your performance to picture in dubbing while keeping it natural, not forced.') },
  { title: tr('التعليق الوثائقي', 'Documentary narration'), desc: tr('تُتقن النبرة التي تجعل المستمع يصدّق الراوي ويثق بالمحتوى.', 'Master the tone that makes listeners believe the narrator and trust the content.') },
  { title: tr('الإعلان التجاري والبرومو', 'Commercials and promos'), desc: tr('تؤدي النصوص البيعية والترويجية بوضوح ومرونة تلائم العلامة التجارية.', 'Deliver sales and promo scripts with clarity and flexibility that fit the brand.') },
  { title: tr('الكتب الصوتية والسرد الطويل', 'Audiobooks and long-form narration'), desc: tr('تحافظ على الإيقاع والحضور الصوتي عبر النصوص الطويلة والمتنوعة.', 'Keep your pace and vocal presence steady across long, varied texts.') },
  { title: tr('احتراف السوق: التسعير والبريف', 'Working the market: pricing and briefs'), desc: tr('تتعامل مع بريف العميل، وتسعّر عملك، وتسلّم ملفات بمواصفات البث.', 'Handle client briefs, price your work and deliver files to broadcast spec.') },
  { title: tr('بناء الديمو ريل', 'Building your demo reel'), desc: tr('تختار مقاطعك الأقوى وتبني تتابعاً احترافياً يقدّمك للعملاء والوكالات.', 'Pick your strongest clips and sequence them professionally to pitch yourself to clients and agencies.') },
];

const buildConfig = (tr: Tr): CoursePageLayoutProps => {
  const lectures = buildLectures(tr);
  const trackNote = tr('تتركّز المحاور التدريبية ومشروع التخرّج في المسار الذي تختاره.', 'The training modules and graduation project focus on the track you choose.');
  return {
    courseSlug: 'voiceover-advanced',
    accent: 'teal',
    cohortCourseSlug: 'voiceover',
    cohortLevel: 'advanced',
    title: tr('التعليق الصوتي · المسار المتقدّم', 'Voice-over · Advanced Track'),
    categoryBadge: tr('التعليق الصوتي', 'Voice-over'),
    levelBadge: tr('المسار المتقدّم', 'Advanced Track'),
    description: tr(
      'لست هنا لتبدأ، بل لتُتقن. المسار المتقدّم للمعلّقين الذين ضبطوا الأساس ويريدون أداءً يُنافس في السوق. تختار مسار تخصّصك، وتتعمّق فيه حتى مشروع تخرّج احترافي يُقدَّم للعملاء.',
      "You're not here to start — you're here to master. The Advanced Track is for voice artists who have the basics down and want performance that competes in the market. Pick your specialism and go deep, all the way to a professional graduation project you can pitch to clients.",
    ),
    heroImage: heroCover,
    heroImagePosition: '50% 36%',
    showBackLink: true,
    installmentStyle: 'green',
    defaultModeKey: 'onsite',
    modes: [
      {
        key: 'onsite',
        label: tr('حضوري', 'In-person'),
        icon: 'map-pin',
        platform: tr('استوديو كاسيت', 'Kaseet Studio'),
        price: '250',
        currency: 'JOD',
        cohortFilter: 'onsite',
        badgeSeats: tr('5 مقاعد', '5 seats'),
        badgeMeetings: tr('8 محاضرات', '8 sessions'),
        badgeHours: tr('16 ساعة', '16 hours'),
        waPhone: '962790234483',
        waMessage: tr(
          'السلام عليكم، أرغب في التسجيل في دورة التعليق الصوتي · المسار المتقدّم (حضوري)',
          "Hello, I'd like to enrol in the Voice-over · Advanced Track course (in-person)",
        ),
        accentStyle: 'gold',
      },
      {
        key: 'live',
        label: tr('أونلاين مباشر', 'Live online'),
        icon: 'wifi',
        platform: 'Google Meet',
        price: '350',
        currency: '$',
        cohortFilter: 'live',
        badgeSeats: tr('5 مقاعد', '5 seats'),
        badgeMeetings: tr('8 محاضرات', '8 sessions'),
        badgeHours: tr('16 ساعة', '16 hours'),
        waPhone: '962771052222',
        waMessage: tr(
          'السلام عليكم، أرغب في التسجيل في دورة التعليق الصوتي · المسار المتقدّم (أونلاين مباشر)',
          "Hello, I'd like to enrol in the Voice-over · Advanced Track course (Live online)",
        ),
        accentStyle: 'teal',
      },
    ],
    heroTrainers: [
      { img: omarImg, name: tr('عمر الدرابكة', 'Omar Al-Darabkeh') },
      { img: yasarImg, name: tr('يسار عبده', 'Yasar Abdo') },
    ],
    shareTitle: tr('التعليق الصوتي · المسار المتقدّم — كاسيت أكاديمي', 'Voice-over · Advanced Track — Kaseet Academy'),
    shareDescription: tr('مسارات متقدّمة في التعليق الصوتي مع عمر الدرابكة ويسار عبده.', 'Advanced voice-over tracks with Omar Al-Darabkeh and Yasar Abdo.'),
    admission: {
      title: tr('قبل أن تسجّل · تجربة أداء', 'Before you enrol · Audition'),
      subtitle: tr('المستوى المتقدّم ليس مفتوحاً للجميع — بل لمن جاهز له.', "The advanced level isn't open to everyone — only to those ready for it."),
      body: tr('قبل الالتحاق بأيّ مسار، يستمع المدرّب إلى أدائك ويقرّر:', 'Before you join any track, the trainer listens to your read and decides:'),
      acceptedLabel: tr('مقبول', 'Accepted'),
      acceptedText: tr('تلتحق بالمسار الذي اخترته مباشرةً.', 'You join the track you chose straight away.'),
      practiceLabel: tr('بحاجة إلى تمرين', 'Needs more practice'),
      practiceText: tr('نوجّهك إلى ما يرفع مستواك أولاً، ثم تُعيد التجربة.', "We point you to what will raise your level first, then you audition again."),
      note: tr(
        'هذا الشرط يحمي مستوى المجموعة، ويضمن أنّك تدخل مسارك وأنت جاهز للأداء المتقدّم لا للتأسيس. التسجيل في أيّ دفعة مشروط باجتياز تجربة الأداء.',
        "This keeps the group's level high and makes sure you start your track ready for advanced work, not foundations. Enrolment in any cohort depends on passing the audition.",
      ),
    },
    programDescription: tr(
      'البرنامج المتقدّم موجَّه لمن أتمّ أساسيات التعليق الصوتي أو يملك خبرة عملية سابقة. لا يعيد الأساس، بل يبني فوقه: ينقلك من «صوت سليم» إلى «أداء يُطلَب في السوق». تتعمّق في المهارة المتقدّمة داخل المسار الذي تختاره، وتُنتج مشروع تخرّج احترافياً بيد مهندس صوت — هو بطاقتك أمام العملاء والوكالات. شرط الالتحاق: إتمام الأساسيات أو خبرة عملية معادِلة. هذا مستوى متقدّم لا يبدأ من الصفر.',
      'The advanced programme is for people who have completed Voice-over Fundamentals or already have hands-on experience. It doesn\'t repeat the basics — it builds on them, taking you from "a sound voice" to "a performance the market asks for". You go deep into advanced skills within your chosen track and produce a professional graduation project, engineered by a sound engineer — your calling card for clients and agencies. Entry requirement: completion of the Fundamentals or equivalent hands-on experience. This is an advanced level; it does not start from zero.',
    ),
    advisors: [
      { name: tr('آية القماز', 'Aya Al-Qammaz'), role: tr('مستشارة التسجيل · حضوري', 'Enrolment advisor · In-person'), img: ayaImg, href: 'https://wa.me/962790234483' },
      { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة التسجيل · أونلاين مباشر', 'Enrolment advisor · Live online'), img: yaqoutImg, href: 'https://wa.me/962771052222' },
    ],
    goals: [
      { icon: <SlidersHorizontal size={20} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('تحكّم كامل في الأداء', 'Full control of your performance'), text: tr('تنتقل بين النبرات والأحاسيس بقرارٍ واعٍ لا بالمصادفة، وتكرّر الأداء نفسه بثبات عند الإعادة.', 'Switch tones and emotions by deliberate choice, not by chance, and repeat the same read reliably on every take.') },
      { icon: <Mic2 size={20} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('عمق في تخصّصك', 'Depth in your specialism'), text: tr('تتعمّق في متطلّبات مسارك المتقدّم حتى تؤدّي بمستوى يُنافس المحترفين فيه.', 'Go deep into what your advanced track demands until you perform at a level that competes with the pros.') },
      { icon: <AudioLines size={20} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('أداء تحت ضغط الجودة', 'Performing to a quality bar'), text: tr('تلبّي معايير التسجيل الاحترافي: نظافة الأداء، ودقّة التوقيت، والالتزام بروح النصّ.', 'Meet professional recording standards: clean delivery, precise timing and staying true to the script.') },
      { icon: <BriefcaseBusiness size={20} strokeWidth={1.8} color={ACCENT_INK} />, title: tr('الجاهزية للسوق', 'Market readiness'), text: tr('تعرف كيف تُسعّر، وكيف تتعامل مع بريف العميل، وكيف تسلّم ملفاً بمواصفات البثّ.', 'Know how to price your work, handle a client brief and deliver files to broadcast spec.') },
    ],
    outcomes: [
      { n: '01', title: tr('تطبيقات أداء موجَّهة داخل مسارك', 'Guided performance work in your track'), text: tr('أعمال موثّقة تدخل محفظتك مباشرةً وتتركّز في مسارك المختار.', 'Documented pieces that go straight into your portfolio, focused on your chosen track.') },
      { n: '02', title: tr('تمارين تحكّم في النبرة والإيقاع', 'Tone and rhythm control drills'), text: tr('تطبيقات صوتية تساعدك على ثبات الأداء ودقّة الإيقاع.', 'Voice exercises that build consistency and precise timing.') },
      { n: '03', title: tr('تسجيلات مُصحَّحة على أذن المدرّب', "Recordings corrected by the trainer's ear"), text: tr('مراجعات عملية ترفع جودة أدائك داخل تخصّصك.', 'Practical reviews that lift the quality of your work in your specialism.') },
      { n: '04', title: tr('قطعة أداء متقدّمة بمعايير البثّ', 'An advanced piece to broadcast standard'), text: tr('عمل احترافي يلبّي معايير نظافة الأداء ودقّة التوقيت.', 'Professional work that meets standards for clean delivery and precise timing.') },
      { n: '★', title: tr('مشروع تخرّج كامل في مسارك · منتَج ومهندَس', 'A full graduation project in your track · produced and engineered'), text: tr('المخرج الأهم: قطعة العمل في مسارك أمام العملاء.', 'The most important outcome: your showcase piece for clients.') },
    ],
    graduationProject: {
      intro: tr(
        'بعد إتمام المحاضرات، تدخل الاستوديو لإنتاج مشروع تخرّج كامل <strong style="color:#18202F">في المسار الذي اخترته — لا واجباً دراسياً، بل قطعة حقيقية بجودة النشر تُقدَّم للعملاء والوكالات.</strong>',
        'Once the sessions are done, you go into the studio to produce a complete graduation project <strong style="color:#18202F">in your chosen track — not homework, but a real, release-quality piece you can pitch to clients and agencies.</strong>',
      ),
      sessions: [
        { num: '01', title: tr('تجهيز المادّة وبناء السيناريو', 'Preparing material and building the script'), body: tr('تختار مشروع مسارك وتبني السيناريو والمعالجة مع المدرّب.', 'You choose your track project and build the script and treatment with your trainer.') },
        { num: '02', title: tr('التسجيل في الاستوديو', 'Recording in the studio'), body: tr('تسجيل احترافي بشروط البثّ، مع توجيه مباشر على المايك.', 'A professional recording to broadcast spec, with live direction at the mic.') },
        { num: '03', title: tr('المكساج والمعالجة', 'Mixing and processing'), body: tr('معالجة صوت ومكساج بيد مهندس متخصّص.', 'Audio processing and mixing by a specialist engineer.') },
        { num: '★', title: tr('الهندسة والتسليم', 'Mastering and delivery'), body: tr('ماستر نهائي وتصدير بمواصفات النشر العالمية.', 'Final master and export to international publishing specs.') },
      ],
      finalOutput: tr(
        'مشروع تخرّج كامل في مسارك المختار — منتَج ومهندَس بالكامل بيد مهندس صوت متخصّص، ليكون أقوى قطعة في محفظتك أمام العملاء والوكالات.',
        'A complete graduation project in your chosen track — fully produced and engineered by a specialist sound engineer, to be the strongest piece in your portfolio for clients and agencies.',
      ),
    },
    curriculumModes: [
      { key: 'onsite', label: tr('حضوري', 'In-person'), icon: 'map-pin', accentStyle: 'gold', lectures, note: trackNote },
      { key: 'live', label: tr('أونلاين مباشر', 'Live online'), icon: 'wifi', accentStyle: 'teal', lectures, note: trackNote },
    ],
    trainers: [
      {
        img: omarImg, name: tr('عمر الدرابكة', 'Omar Al-Darabkeh'), title: tr('معلّق صوتي محترف، ومدرّب أداء وإلقاء خطابي', 'Professional voice artist, performance and public speaking coach'),
        bio: tr(
          'سجّل بصوته مئات الأفلام الوثائقية والإعلانات التجارية لكبرى الشركات والمؤسسات الإعلامية في الخليج والشرق الأوسط. حاصل على دبلوم الإعلام من الأكاديمية العالمية للفنون والإبداع في فلوريدا، بخبرة تزيد على اثنتَي عشرة سنة في التدريب الصوتي.',
          'He has voiced hundreds of documentaries and commercials for major companies and media organisations across the Gulf and the Middle East. He holds a diploma in media from the International Academy of Arts and Creativity in Florida and has more than twelve years of experience in voice training.',
        ),
        badges: [{ label: tr('مئات الأعمال المسجلة', 'Hundreds of recorded works'), type: 'achieve' }, { label: tr('خبرة +12 سنة', '12+ years of experience'), type: 'achieve' }, { label: tr('دبلوم إعلام — فلوريدا', 'Media diploma — Florida'), type: 'qual' }],
      },
      {
        img: yasarImg, name: tr('يسار عبده', 'Yasar Abdo'), title: tr('مدرّبة إعلامية، وخبيرة تعليق صوتي، ومختصّة في تطوير الأداء الصوتي', 'Media trainer, voice-over expert and voice performance specialist'),
        bio: tr(
          'مدرّبة معتمدة لدى الأمم المتحدة والمؤسسات الوطنية، بخبرة تزيد على عشرين عاماً في الإعلام والتعليق الصوتي والتدريب المهني. تحمل بكالوريوس اللغة الإنجليزية وعلم الأصوات (Phonetics)، وماجستير حقوق الإنسان. تشمل خبرتها الدبلجة والأفلام الوثائقية والكتب الصوتية والتعليق الإعلاني.',
          'A trainer accredited by the United Nations and national institutions, with more than twenty years in media, voice-over and professional training. She holds a BA in English and Phonetics and an MA in Human Rights. Her work spans dubbing, documentaries, audiobooks and commercial voice-over.',
        ),
        badges: [{ label: tr('+5,000 طالب مدرَّب', '5,000+ students trained'), type: 'achieve' }, { label: tr('خبرة +20 سنة', '20+ years of experience'), type: 'achieve' }, { label: tr('معتمدة لدى الأمم المتحدة', 'UN-accredited trainer'), type: 'cert' }],
      },
    ],
  };
};

export default function CourseVoiceoverAdvancedPage() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('التعليق الصوتي · المسار المتقدّم', 'Voice-over · Advanced Track'),
    description: tr(
      'مسارات متقدّمة في التعليق الصوتي للمعلّقين الراغبين في إتقان الأداء وإنجاز مشروع تخرّج احترافي — كاسيت أكاديمي.',
      'Advanced voice-over tracks for voice artists who want to master their performance and produce a professional graduation project — Kaseet Academy.',
    ),
  });
  const config = useMemo(() => buildConfig(tr), [tr]);
  return <CoursePageLayout {...config} />;
}
