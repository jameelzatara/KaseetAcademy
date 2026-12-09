/**
 * صفحة ماستركلاس الإعلام — كاسيت أكاديمي
 * هيكل مطابق تماماً لـ MasarSotiPage — نفس الـ tokens والـ CSS والترتيب.
 * §01 Hero  §02 Audience-grid  §03 Cream/Portfolio  §04 Curriculum
 * §05 Modes  §06 Trainers  §07 Checkout  §08 Consultation  §09 FAQs
 */
import { useState, useEffect } from 'react';
import { usePageMeta }         from '../hooks/usePageMeta';
import {
  ChevronDown, ArrowLeft, ArrowRight, MapPin, Wifi, Home, Layers, Clock,
  Target, Radio, ShieldCheck, CheckCircle2, Lock,
} from 'lucide-react';
import { GOLD, OFF, F, FP, INNER, waLink } from './shared/coursePageHelpers';
import { masterclassCheckoutUrl } from '../lib/masterclassCheckout';
import { useMasterclassLive, type MasterclassCohort } from '../hooks/useMasterclassLive';
import NextCohort from './shared/MasterclassNextCohort';
import LocalPrice from '../components/LocalPrice';
import { useLang, type Bi } from '@/i18n/LanguageContext';

import wajeezLogo     from '@assets/optimized/wajeez-logo-96.webp';
import coverMasar     from '@assets/optimized/media-masterclass-cover-1600.webp';
import instructorRami from '@assets/optimized/auto/رامي_ابو_جبارة_1785777158127.webp';
import instructorRana from '@assets/optimized/trainer-rana-900.webp';
import advisorYaqout  from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1785852509109.webp';
import advisorAya     from '@assets/optimized/auto/0_اية_القماز_1786476075148.webp';

/* ── tokens — identical to MasarSotiPage ───────────────────────── */
const GLD  = GOLD;                      // fills, borders, icons
const GLDT = 'var(--k-gold-text)';      // gold used as text on the page background
const GS   = 'rgba(255,193,7,0.09)';
const GL   = 'rgba(255,193,7,0.26)';
const MUT  = 'var(--k-mut)';
const LT   = 'var(--k-lt)';
const CARD = 'rgb(var(--k-w) / 0.04)';
const CBR  = 'rgb(var(--k-w) / 0.08)';
const INK  = '#18202F';
const INK2 = '#56617A';
// Page-scoped theme colours (defined in the <style> block below; dark values = original literals)
const CYAN    = 'var(--elam-cyan)';
const VIOLET  = 'var(--elam-violet)';
const VIOLET2 = 'var(--elam-violet-2)';
// Black shades / shadows: identical in dark, softened in light
const sink = (a: number) => `rgb(var(--k-shadow) / calc(${a} * var(--elam-k, 1)))`;
// Text over the hero photo's dark overlay stays light in both themes
const PHOTO_LT = '#C8D3E2';

/* ── WhatsApp ───────────────────────────────────────────────────── */
const WA_PHONE_LIVE   = '962771052222';   // ياقوت
const WA_PHONE_ONSITE = '962790234483';   // آية

/* ── wave thumbnail (identical helper) ─────────────────────────── */
function waveThumb(seed: number, n = 38, w = 120, h = 26): string {
  let s = ((seed * 1234567 + 89) >>> 0);
  const rand = () => { s = ((s * 1664525 + 1013904223) >>> 0); return s / 4294967296; };
  const step = w / n;
  const lines = Array.from({ length: n }, (_, i) => {
    const a = (0.28 + rand() * 0.72) * (h / 2 - 1);
    const x = i * step + step / 2;
    return `<line x1="${x.toFixed(1)}" y1="${(h/2-a).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(h/2+a).toFixed(1)}"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${lines.join('')}</g></svg>`;
}

/* ── data ────────────────────────────────────────────────────────── */
type StationCopy = { title: string; sub: string; chips: string[]; project: string; hours: string; note: string };
type Station = { n: string; phase: 1 | 2 | 3; standalone: boolean } & Bi<StationCopy>;

const STATIONS: Station[] = [
  { n:'01', phase:1, standalone:true,
    ar: { title:'التقديم التلفزيوني والإذاعي',
      sub:'مرحلة التأسيس — الحضور والإلقاء والتقديم أمام الكاميرا.',
      chips:['الإلقاء الاحترافي','لغة الجسد','الحضور أمام الكاميرا','قراءة النشرة','تقديم البرامج','إدارة الحوارات','المقابلات','البث المباشر'],
      project:'تقرير مرئي كامل يُقدَّم أمام الكاميرا ويُقيَّم من لجنة مدربين.',
      hours:'16 ساعة', note:'متاحة كدورة مستقلة: المذيع المحترف' },
    en: { title:'TV & radio presenting',
      sub:'Foundation phase — presence, delivery and presenting on camera.',
      chips:['Professional delivery','Body language','On-camera presence','Reading the news','Hosting programmes','Moderating discussions','Interviews','Live broadcasting'],
      project:'A complete video report presented on camera and assessed by a panel of trainers.',
      hours:'16 hours', note:'Also available as a standalone course: The Professional Presenter' } },
  { n:'02', phase:1, standalone:false,
    ar: { title:'التعليق الصوتي (Voice Over)',
      sub:'مرحلة التأسيس — ضبط الصوت والنبرة والتنفس.',
      chips:['أساسيات الأداء الصوتي','التنفس الصحيح','مخارج الحروف','ضبط النبرات'],
      project:'تسجيل صوتي مقيَّم: إعلان، تمهيد برنامج، أو خبر.',
      hours:'6 ساعات', note:'' },
    en: { title:'Voice-over',
      sub:'Foundation phase — tuning your voice, tone and breathing.',
      chips:['Voice performance basics','Correct breathing','Articulation','Controlling tone'],
      project:'An assessed voice recording: an ad, a programme intro or a news item.',
      hours:'6 hours', note:'' } },
  { n:'03', phase:2, standalone:false,
    ar: { title:'الصحافة والتحرير الإعلامي',
      sub:'مرحلة التخصص — الكتابة والتحرير الصحفي الاحترافي.',
      chips:['الخبر','التقرير','التحقيق','المقال','التحرير الرقمي','العناوين','التحقق من الأخبار'],
      project:'تقرير صحفي مكتوب مع تحقيق من مصادر متعددة.',
      hours:'12 ساعة', note:'' },
    en: { title:'Journalism & editorial writing',
      sub:'Specialisation phase — professional news writing and editing.',
      chips:['News stories','Reports','Investigations','Opinion pieces','Digital editing','Headlines','Fact-checking'],
      project:'A written news report backed by a multi-source investigation.',
      hours:'12 hours', note:'' } },
  { n:'04', phase:2, standalone:false,
    ar: { title:'المراسل الميداني',
      sub:'مرحلة التخصص — التغطية الميدانية والتقارير المصوَّرة.',
      chips:['الوقفة الميدانية','التقارير','التغطيات','البث المباشر','صناعة القصة','السلامة المهنية'],
      project:'تقرير ميداني مصوَّر يُجهَّز كاملاً: تصوير وتعليق وإخراج.',
      hours:'12 ساعة', note:'' },
    en: { title:'Field reporting',
      sub:'Specialisation phase — on-the-ground coverage and filmed reports.',
      chips:['Live stand-ups','Reports','Coverage','Live broadcasting','Building the story','Safety in the field'],
      project:'A filmed field report you produce end to end: shooting, narration and editing.',
      hours:'12 hours', note:'' } },
  { n:'05', phase:2, standalone:false,
    ar: { title:'صناعة المحتوى الإعلامي',
      sub:'مرحلة التخصص — المحتوى الرقمي وصناعة الريلز.',
      chips:['كتابة السكريبت','الريلز','صناعة الهوية','تصوير المحتوى','السرد القصصي','استراتيجيات النشر'],
      project:'سلسلة محتوى من ثلاث قطع لعلامة تجارية أو موضوع إعلامي.',
      hours:'10 ساعات', note:'' },
    en: { title:'Media content creation',
      sub:'Specialisation phase — digital content and making reels.',
      chips:['Scriptwriting','Reels','Building an identity','Filming content','Storytelling','Publishing strategies'],
      project:'A three-part content series for a brand or a media topic.',
      hours:'10 hours', note:'' } },
  { n:'06', phase:2, standalone:false,
    ar: { title:'البودكاست',
      sub:'مرحلة التخصص — إعداد الحلقات وإدارة الحوار وصناعة الصوت.',
      chips:['إعداد الحلقة','كتابة الأسئلة','إدارة الحوار','التسجيل','المونتاج الأساسي','نشر البودكاست'],
      project:'حلقة بودكاست منتَجة ومنشورة على إحدى المنصات.',
      hours:'10 ساعات', note:'' },
    en: { title:'Podcasting',
      sub:'Specialisation phase — planning episodes, leading conversations and crafting audio.',
      chips:['Episode planning','Writing questions','Leading the conversation','Recording','Basic editing','Publishing a podcast'],
      project:'A produced podcast episode published on a major platform.',
      hours:'10 hours', note:'' } },
  { n:'07', phase:2, standalone:false,
    ar: { title:'الإعلام الرقمي والمتحدث الرسمي',
      sub:'مرحلة التخصص — التصريحات وإدارة الأزمات الإعلامية.',
      chips:['التعامل مع الإعلام','المؤتمرات الصحفية','التصريحات','إدارة الأزمات الإعلامية','بناء الرسائل'],
      project:'محاكاة مؤتمر صحفي مع إدارة موقف أزمة.',
      hours:'10 ساعات', note:'' },
    en: { title:'Digital media & the official spokesperson',
      sub:'Specialisation phase — statements and media crisis management.',
      chips:['Working with the media','Press conferences','Statements','Media crisis management','Message building'],
      project:'A simulated press conference that handles a crisis scenario.',
      hours:'10 hours', note:'' } },
  { n:'08', phase:2, standalone:false,
    ar: { title:'الإنتاج الإعلامي',
      sub:'مرحلة التخصص — الإخراج والإنتاج المرئي الكامل.',
      chips:['التخطيط للإنتاج','كتابة السيناريو','التصوير','الإخراج','أساسيات المونتاج','إدارة فريق الإنتاج'],
      project:'فيلم قصير أو مقطع إعلامي منتَج بالكامل.',
      hours:'12 ساعة', note:'' },
    en: { title:'Media production',
      sub:'Specialisation phase — directing and full video production.',
      chips:['Production planning','Scriptwriting','Filming','Directing','Editing basics','Managing a production team'],
      project:'A short film or media piece produced from start to finish.',
      hours:'12 hours', note:'' } },
  { n:'09', phase:2, standalone:false,
    ar: { title:'الذكاء الاصطناعي للإعلاميين',
      sub:'مرحلة التخصص — أدوات المستقبل في الإعلام.',
      chips:['كتابة الأخبار بالذكاء الاصطناعي','صناعة السكريبت','تحويل النص إلى صوت','توليد الصور','أدوات المونتاج','الترجمة والدبلجة','التحقق من المعلومات'],
      project:'مشروع إعلامي كامل منتَج بأدوات الذكاء الاصطناعي.',
      hours:'8 ساعات', note:'' },
    en: { title:'AI for media professionals',
      sub:'Specialisation phase — the tools shaping the future of media.',
      chips:['AI-assisted news writing','Script creation','Text-to-speech','Image generation','Editing tools','Translation & dubbing','Fact-checking'],
      project:'A complete media project produced with AI tools.',
      hours:'8 hours', note:'' } },
  { n:'10', phase:3, standalone:false,
    ar: { title:'القيادة الإعلامية',
      sub:'مرحلة القيادة — الإدارة والاستراتيجية وبناء المؤسسة الإعلامية.',
      chips:['إدارة المؤسسات الإعلامية','التخطيط الإعلامي','إدارة فرق العمل','بناء الهوية الإعلامية','إدارة المشاريع الإعلامية'],
      project:'خطة إعلامية متكاملة لمؤسسة أو مشروع.',
      hours:'10 ساعات', note:'' },
    en: { title:'Media leadership',
      sub:'Leadership phase — management, strategy and building a media organisation.',
      chips:['Managing media organisations','Media planning','Leading teams','Building a media identity','Managing media projects'],
      project:'A complete media plan for an organisation or project.',
      hours:'10 hours', note:'' } },
];

const PHASE_BANDS = [
  { from:0, to:2,  label:{ ar:'المرحلة الأولى',  en:'Phase one'   }, sub:{ ar:'التأسيس',          en:'Foundation'       }, color: GLDT   },
  { from:2, to:9,  label:{ ar:'المرحلة الثانية', en:'Phase two'   }, sub:{ ar:'التخصّصات',         en:'Specialisations'  }, color: CYAN   },
  { from:9, to:10, label:{ ar:'المرحلة الثالثة', en:'Phase three' }, sub:{ ar:'القيادة الإعلامية', en:'Media leadership' }, color: VIOLET },
];

const PORTFOLIO = [
  { n:'01', title:{ ar:'تقرير مرئي',    en:'Video report'     }, kind:{ ar:'تقديم',   en:'Presenting' }, hot:false },
  { n:'02', title:{ ar:'تقرير صحفي',   en:'News report'      }, kind:{ ar:'صحافة',   en:'Journalism' }, hot:false },
  { n:'03', title:{ ar:'تقرير ميداني', en:'Field report'     }, kind:{ ar:'ميدان',   en:'Field'      }, hot:true  },
  { n:'04', title:{ ar:'سلسلة محتوى',  en:'Content series'   }, kind:{ ar:'محتوى',   en:'Content'    }, hot:false },
  { n:'05', title:{ ar:'حلقة بودكاست', en:'Podcast episode'  }, kind:{ ar:'بودكاست', en:'Podcast'    }, hot:true  },
  { n:'06', title:{ ar:'محاكاة صحفية', en:'Press simulation' }, kind:{ ar:'محاكاة',  en:'Simulation' }, hot:false },
  { n:'07', title:{ ar:'فيلم إعلامي',  en:'Media film'       }, kind:{ ar:'إنتاج',   en:'Production' }, hot:true  },
  { n:'08', title:{ ar:'مشروع الذكاء', en:'AI project'       }, kind:{ ar:'AI',       en:'AI'         }, hot:false },
];

const AUDIENCE_ITEMS: Bi<string[]> = {
  ar: [
    'تتحدّث أمام الكاميرا بحضور كاريزمي وتفاعل طبيعي مع العدسة',
    'تبني هويتك الإعلامية الخاصة التي تميزك في سوق الإعلام',
    'تتقن قراءة وإلقاء النصوص الإخبارية والبرامجية بتمكّن',
    'تدير الحوارات التلفزيونية بذكاء وقدرة على توجيه الضيوف',
    'تتعامل باحترافية مع البث المباشر والمواقف الطارئة',
    'تتحكم في لغة الجسد ونبرات الصوت لتوصيل الرسالة بدقة',
    'تبني جسور الثقة مع جمهورك عبر الشاشة من اللحظة الأولى',
    'تستخدم أدوات التقديم لجذب انتباه المشاهد في الاستوديو والميدان',
    'توازن بين الالتزام بالسكريبت والارتجال العفوي المؤثر',
  ],
  en: [
    'Speak on camera with real charisma and a natural connection to the lens',
    'Build your own media identity that sets you apart in the industry',
    'Read and deliver news and programme scripts with confidence',
    'Lead TV discussions smartly and steer your guests with ease',
    'Handle live broadcasts and unexpected moments like a professional',
    'Control your body language and tone to land your message precisely',
    'Build trust with your audience through the screen from the first second',
    'Use presenting techniques to hold viewers’ attention in the studio and the field',
    'Balance sticking to the script with natural, compelling improvisation',
  ],
};

const TRAINERS = [
  { id:'rami',
    name:{ ar:'رامي أبو جبارة', en:'Rami Abu Jbara' },
    role:{ ar:'صحفي تلفزيوني — مدرّب الإعلامي الشامل', en:'TV journalist — lead media trainer' },
    bio:{ ar:'خبرة تمتد لـ 17 عاماً في الصحافة التلفزيونية والقيادة التحريرية؛ تنقّل خلالها بين كبرى المؤسسات الإعلامية مثل Sky News عربية، وصولاً إلى رئاسة تحرير «الشرق مع Bloomberg».',
          en:'17 years in television journalism and editorial leadership, working with major outlets such as Sky News Arabia and rising to editor-in-chief of Asharq with Bloomberg.' },
    chips:{ ar:['الصحافة التلفزيونية','القيادة التحريرية','Sky News عربية','الشرق مع Bloomberg'],
            en:['TV journalism','Editorial leadership','Sky News Arabia','Asharq with Bloomberg'] },
    img: instructorRami, imgPosition: '50% 15%' },
  { id:'rana',
    name:{ ar:'أ. رنا محمد العزام', en:'Rana Al-Azzam' },
    role:{ ar:'مدرّبة الأداء والتحرير اللغوي والتقديم التلفزيوني', en:'Trainer in performance, language editing and TV presenting' },
    bio:{ ar:'إعلامية ومدربة أداء متخصصة في التقديم التلفزيوني والتحرير اللغوي وتأهيل المتحدث الرسمي — تُدرّس محطتَي التأسيس في المسار وتُشرف على تطوير الحضور الإعلامي لكل متدرّب.',
          en:'Broadcaster and performance coach specialising in TV presenting, language editing and spokesperson training. She teaches the track’s two foundation stations and guides every trainee’s on-screen presence.' },
    chips:{ ar:['الإعلام التلفزيوني','التحرير اللغوي','المتحدث الرسمي','الحضور الإعلامي'],
            en:['Television','Language editing','Official spokesperson','Media presence'] },
    img: instructorRana, imgPosition: '50% 12%' },
];

const OUTCOMES = [
  { n:'01', title:{ ar:'أداء وحضور مضبوطان', en:'Polished delivery and presence' },
    desc:{ ar:'إلقاء نظيف، لغة جسد واعية، ثقة حقيقية أمام الكاميرا — لا ارتجالاً بل تأسيساً.',
           en:'Clean delivery, conscious body language and real confidence on camera — built on solid foundations, not guesswork.' } },
  { n:'02', title:{ ar:'تخصص مهني محدد', en:'A clear professional specialism' },
    desc:{ ar:'تتخرّج بعنوان واضح: مراسل، معدّ، صانع محتوى، أو متحدث رسمي — لا مجرد "مهتم بالإعلام".',
           en:'You graduate with a clear title: reporter, producer, content creator or spokesperson — not just "interested in media".' } },
  { n:'03', title:{ ar:'محفظة أعمال احترافية', en:'A professional portfolio' },
    desc:{ ar:'ثمانية مشاريع مصوَّرة موثَّقة على مدار المسار، مع فيلم إعلامي مكتمل يُمثّل مشروع التخرّج.',
           en:'Eight documented, filmed projects across the track, plus a finished media film as your graduation project.' } },
  { n:'04', title:{ ar:'شهادة معتمدة من وجيز', en:'Certificate accredited by Wajeez' },
    desc:{ ar:'شهادة المسار صادرة عن كاسيت أكاديمي ومعتمدة من وجيز — أكبر مكتبة صوتية وبودكاست في الشرق الأوسط.',
           en:'Your track certificate is issued by Kaseet Academy and accredited by Wajeez — the largest audio and podcast library in the Middle East.' } },
];

const FAQS: Bi<{ q: string; a: string }[]> = {
  ar: [
    { q:'هل يمكن اختيار بعض المحطات فقط؟',
      a:'لا، ولذلك مقصود. المسار مصمَّم ليخرّج إعلامياً متكاملاً قادراً على الكتابة والتقديم والتغطية والإنتاج، لأن سوق الإعلام اليوم لا يطلب مهارة واحدة بمعزل عن سواها. إن كنتَ تبحث عن مهارة محددة، فالدورة المنفردة هي الخيار الأنسب.' },
    { q:'التعليق الصوتي ثلاث جلسات فقط — لماذا؟',
      a:'لأن هدفه هنا محدود: ضبط تنفّسك ومخارج حروفك ونبرتك تمهيداً للكاميرا والاستوديو في بقية المحطات. أما إن كان هدفك أن تصبح معلّقاً صوتياً محترفاً، فذلك تخصص مستقل يستلزم دورة أعمق.' },
    { q:'أنا مبتدئ تماماً — هل المسار مناسب لي؟',
      a:'نعم، وهذا بالضبط ما بُني عليه المسار. المرحلة التأسيسية لا تفترض أي خبرة سابقة، وتبني معك الإلقاء والحضور والصوت من البداية قبل الدخول إلى التخصصات.' },
    { q:'ما الفرق بين محطة القيادة وباقي المحطات؟',
      a:'المحطات 01–09 تُعلّمك التنفيذ: التقديم، الكتابة، التغطية، والإنتاج. أما المحطة 10 فهي مستوى مختلف تُعلّمك الإدارة: مؤسسة، فريق، خطة، وهوية إعلامية.' },
    { q:'درستُ إحدى الدورات سابقاً — هل تُحتسب لي؟',
      a:'نعم. إن أكملتَ دورة المذيع المحترف معنا، تُخصم قيمتها من سعر المسار ولن تُعيد دراستها، إذ هي نفسها المحطة 01. تحدّث مع ياقوت عبر واتساب لمراجعة سجلك.' },
    { q:'ما الفرق بين الحضوري والمباشر التفاعلي؟',
      a:'المنهج والمدرّبون ومستوى التدريب واحد في الحالتين. الفرق في بيئة التعلّم: في الحضوري تتدرّب وتصوَّر داخل استوديو الإنتاج في كاسيت مع تصحيح فوري. وفي المباشر تتدرّب من موقعك عبر جلسات حيّة مع المدرّب وتُحفظ لك التسجيلات.' },
    { q:'من أيّ جهة معتمدة الشهادة؟',
      a:'الشهادة صادرة عن كاسيت أكاديمي ومعتمدة من تطبيق وجيز، أكبر مكتبة صوتية وبودكاست في الشرق الأوسط.' },
    { q:'هل الدفع آمن؟ وهل التقسيط متاح؟',
      a:'الدفع إلكتروني عبر Stripe (بوابة دفع آمنة ومشفّرة). والتقسيط متاح: تُسدَّد دفعة أولى لتثبيت المقعد، وتتوزّع الدفعات المتبقية على مراحل المسار.' },
  ],
  en: [
    { q:'Can I take only some of the stations?',
      a:'No — and that’s deliberate. The track is designed to produce a well-rounded media professional who can write, present, report and produce, because today’s media market rarely wants one skill in isolation. If you’re after one specific skill, a standalone course is the better fit.' },
    { q:'Why is voice-over only three sessions?',
      a:'Because its goal here is focused: tuning your breathing, articulation and tone to prepare you for the camera and studio in the stations that follow. If you want to become a professional voice-over artist, that’s a separate specialism that needs a deeper course.' },
    { q:'I’m a complete beginner — is this track right for me?',
      a:'Yes — that’s exactly what it’s built for. The foundation phase assumes no prior experience and builds your delivery, presence and voice from scratch before you move on to the specialisations.' },
    { q:'How is the leadership station different from the others?',
      a:'Stations 01–09 teach you to execute: presenting, writing, reporting and producing. Station 10 works on a different level and teaches you to manage — an organisation, a team, a plan and a media identity.' },
    { q:'I’ve already taken one of your courses — does it count?',
      a:'Yes. If you’ve completed The Professional Presenter course with us, its fee is deducted from the track price and you won’t repeat it, since it is Station 01. Message Yaqout on WhatsApp to review your record.' },
    { q:'What’s the difference between in-person and live online?',
      a:'The curriculum, trainers and standard are the same in both. The difference is the learning environment: in person, you train and get filmed in Kaseet’s production studio with instant feedback. Live online, you train from wherever you are in live sessions with your trainer, and the recordings are saved for you.' },
    { q:'Who accredits the certificate?',
      a:'The certificate is issued by Kaseet Academy and accredited by the Wajeez app, the largest audio and podcast library in the Middle East.' },
    { q:'Is payment secure? Can I pay in instalments?',
      a:'Payment is made online through Stripe, a secure, encrypted payment gateway. Instalments are available: you pay a first instalment to secure your seat, and the remaining payments are spread across the phases of the track.' },
  ],
};

/* ── sub-components ─────────────────────────────────────────────── */
function StationItem({ s, open, onToggle }: { s: Station; open: boolean; onToggle: () => void }) {
  const { tr, lang } = useLang();
  const c = s[lang];
  const isPhase3 = s.phase === 3;
  const ac = isPhase3 ? VIOLET : GLDT;
  const acBorder = isPhase3 ? 'rgba(167,139,250,.45)' : (open ? GL : CBR);
  return (
    <div
      role="button" tabIndex={0}
      aria-expanded={open}
      onClick={onToggle}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
      style={{
        background: open ? `linear-gradient(160deg, ${isPhase3 ? 'rgba(167,139,250,.09)' : GS}, rgb(var(--k-w) / 0.025) 60%)` : CARD,
        border: `1px solid ${acBorder}`,
        borderRadius: 14, padding: '18px 22px', cursor: 'pointer',
        transition: 'border-color .2s, background .2s',
      }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <div style={{
          flexShrink: 0, width: 42, height: 42, borderRadius: 12,
          background: sink(.22),
          border: `1px solid ${acBorder}`,
          display: 'grid', placeContent: 'center',
          fontFamily: FP, fontSize: 14, fontWeight: 700, color: ac,
        }}>{s.n}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontFamily: F, fontSize: 16.5, fontWeight: 800, color: OFF, lineHeight: 1.5 }}>{c.title}</span>
            {s.standalone && (
              <span style={{ fontFamily: F, fontSize: 11, fontWeight: 700, background: GLD, color: '#1A1206', padding: '2px 9px', borderRadius: 999 }}>
                {tr('متاحة منفردةً', 'Also standalone')}
              </span>
            )}
            {isPhase3 && (
              <span style={{ fontFamily: F, fontSize: 11, fontWeight: 700, background: 'rgba(167,139,250,.15)', border: '1px solid rgba(167,139,250,.35)', color: VIOLET2, padding: '2px 9px', borderRadius: 999 }}>
                {tr('القيادة', 'Leadership')}
              </span>
            )}
          </div>
          <div style={{ fontFamily: F, fontSize: 13, color: MUT, lineHeight: 1.7 }}>{c.sub}</div>
        </div>
        <ChevronDown size={16} color="currentColor"
          style={{ color: ac, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .25s', flexShrink: 0, marginTop: 12 }} />
      </div>
      {open && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${CBR}` }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 12 }}>
            {c.chips.map(chip => (
              <span key={chip} style={{ fontFamily: F, fontSize: 12, color: LT, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '4px 11px', borderRadius: 999 }}>{chip}</span>
            ))}
          </div>
          <div style={{ fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.75, marginBottom: 10 }}>
            <span style={{ color: ac, fontWeight: 700 }}>{tr('المشروع التطبيقي: ', 'Hands-on project: ')}</span>{c.project}
          </div>
          {c.note && <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginBottom: 8 }}>{c.note}</div>}
          <div style={{ fontFamily: F, fontSize: 12, color: MUT }}>⏱ {c.hours}</div>
        </div>
      )}
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: CARD, border: `1px solid ${open ? GL : CBR}`, borderRadius: 14, overflow: 'hidden', marginBottom: 10, transition: 'border-color .2s' }}>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '18px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <span style={{ fontFamily: F, fontSize: 15, fontWeight: 700, color: OFF, textAlign: 'start' }}>{q}</span>
        <span aria-hidden="true" style={{ color: GLDT, fontSize: 22, lineHeight: 1, transform: open ? 'rotate(45deg)' : 'none', transition: 'transform .25s', flexShrink: 0 }}>+</span>
      </button>
      {open && (
        <div style={{ padding: '0 22px 18px', fontFamily: F, fontSize: 14, color: MUT, lineHeight: 1.85 }}>{a}</div>
      )}
    </div>
  );
}

/* ── page ────────────────────────────────────────────────────────── */
const scrollToCheckout = () => {
  document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export default function MasarElamiPage() {
  const { tr, isEn, lang, dir } = useLang();
  const Fwd = isEn ? ArrowRight : ArrowLeft;
  const [openIdx,       setOpenIdx]       = useState<number | null>(null);
  const [checkoutMode,  setCheckoutMode]  = useState<'onsite' | 'live'>('onsite');
  const [expandAll,     setExpandAll]     = useState(false);
  // Price, hours and cohorts come from the admin panel (fallbacks only while loading / unset).
  const live = useMasterclassLive('masar-elami');
  const priceJOD = live.onsitePriceJOD ?? 700;
  const priceUSD = live.livePriceUSD ?? 1000;
  const heroHours = live.hours.onsite ?? live.hours.live ?? 40;
  const modeCohort = live.next[checkoutMode];
  // Booking opens the one-screen checkout with cohort, mode and plan already chosen.
  const goCheckout = (m: 'onsite' | 'live', cohortId: number) => {
    window.location.assign(masterclassCheckoutUrl('masar-elami', m, cohortId, 'deposit'));
  };
  const bookCohort = (m: 'onsite' | 'live') => (c: MasterclassCohort) => goCheckout(m, c.id);
  const [stickyVisible, setStickyVisible] = useState(true);

  const WA_CONSULT  = waLink(WA_PHONE_LIVE,   tr('مرحباً، أودّ حجز استشارة تعليمية مجانية عن ماستركلاس الإعلام', 'Hello, I’d like to book a free consultation about the Media Masterclass'));
  const WA_TRACK    = waLink(WA_PHONE_LIVE,   tr('مرحباً، أودّ الاستفسار عن المسار الإعلامي', 'Hello, I’d like to ask about the Media Track'));
  const WA_AYA_LINK = waLink(WA_PHONE_ONSITE, tr('مرحباً آية، أودّ الاستفسار عن ماستركلاس الإعلام الحضوري', 'Hello Aya, I’d like to ask about the in-person Media Masterclass'));

  useEffect(() => {
    const el = document.getElementById('checkout');
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setStickyVisible(false);
      else setStickyVisible(entry.boundingClientRect.top > 0);
    }, { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  usePageMeta({
    title: tr('ماستركلاس الإعلام والأداء الإعلامي', 'Media & On-Air Performance Masterclass'),
    description: tr(
      'مسار إعلامي متكامل: 10 محطات، 40 ساعة تدريبية، 8 مشاريع مصوَّرة. تقديم تلفزيوني، صحافة، محتوى، بودكاست، وإنتاج. شهادة معتمدة من وجيز — كاسيت أكاديمي.',
      'A complete media track: 10 stations, 40 training hours and 8 filmed projects. TV presenting, journalism, content, podcasting and production. Certificate accredited by Wajeez — Kaseet Academy.',
    ),
  });

  function toggle(i: number) { setOpenIdx(openIdx === i ? null : i); setExpandAll(false); }
  function isOpen(i: number) { return expandAll || openIdx === i; }
  function handleExpandAll() { setExpandAll(v => !v); setOpenIdx(null); }

  const WRP: React.CSSProperties = { ...INNER };
  const SH:  React.CSSProperties = { textAlign: 'center', marginBottom: 52 };

  return (
    <div dir={dir} className="page-masar-canvas masar-masterclass-page elam-page" style={{ fontFamily: F, color: OFF, minHeight: '100vh', overflowX: 'hidden' }}>
      <style>{`
        .elam-page { --elam-k:1; --elam-cyan:#67e8f9; --elam-violet:#a78bfa; --elam-violet-2:#c4b5fd; --elam-glass:rgba(2,6,23,.75); --elam-panel:#131B27; --elam-sticky:rgba(10,14,24,0.96); }
        html[data-theme='light'] .elam-page { --elam-k:.3; --elam-cyan:#0E7490; --elam-violet:#6D28D9; --elam-violet-2:#6D28D9; --elam-glass:rgba(255,255,255,.86); --elam-panel:var(--k-surface); --elam-sticky:rgb(var(--k-nav) / .96); }
        @keyframes vu-elam { 0%,100%{height:22%} 50%{height:100%} }
        @keyframes elam-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.8)} }
        .elam-vu-bar { width:3px;border-radius:2px;background:rgba(255,193,7,.85);animation:vu-elam 1.5s ease-in-out infinite; }
        .elam-live-dot { animation:elam-pulse 2s ease-in-out infinite; }
        @media (prefers-reduced-motion:reduce){ .elam-vu-bar,.elam-live-dot{animation:none!important} }
        @media (max-width:768px) {
          .elam-hero-grid { grid-template-columns:1fr !important; }
          .elam-hero-shot { max-width:300px !important; order:-1; margin:0 auto 20px; }
          .elam-modes-grid { grid-template-columns:1fr !important; }
          .elam-aud-grid   { grid-template-columns:1fr !important; }
        }
        :focus-visible { outline:2px solid #FFC107 !important;outline-offset:3px !important;border-radius:4px !important; }
      `}</style>

      {/* ═══════════════════════════════════════
          §01 HERO
      ═══════════════════════════════════════ */}
      <section className="sec sec--hero" style={{ padding: '0 0 88px' }}>
        <div style={WRP}>

          {/* breadcrumb */}
          <nav aria-label={tr('مسار التنقل', 'Breadcrumb')} style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 96, marginBottom: 28 }}>
            <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 12.5, color: MUT, textDecoration: 'none' }}>
              <Home size={12} strokeWidth={2} /> {tr('الرئيسية', 'Home')}
            </a>
            <span style={{ color: 'rgb(var(--k-w) / .20)', fontSize: 11 }}>/</span>
            <a href="/#masterclasses" style={{ fontFamily: F, fontSize: 12.5, color: MUT, textDecoration: 'none' }}>{tr('الماستركلاسات', 'Masterclasses')}</a>
            <span style={{ color: 'rgb(var(--k-w) / .20)', fontSize: 11 }}>/</span>
            <span style={{ fontFamily: F, fontSize: 12.5, color: GLDT }}>{tr('المسار الإعلامي', 'Media Track')}</span>
          </nav>

          <div className="elam-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1.12fr .88fr', gap: 52, alignItems: 'center' }}>

            <div>
              {/* pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: GS, border: `1px solid ${GL}`, color: GLDT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>
                  <Target size={12} strokeWidth={2.2} /> {tr('للمبتدئين والصاعدين', 'For beginners and rising talent')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(103,232,249,.08)', border: '1px solid rgba(103,232,249,.22)', color: CYAN, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>
                  <Radio size={12} strokeWidth={2.2} /> {tr('صحافة وإعلام', 'Journalism & media')}
                </span>
              </div>

              <h1 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(34px,5vw,58px)', lineHeight: 1.22, letterSpacing: -1.2, margin: 0, color: OFF }}>
                {tr('ماستركلاس الإعلام', 'Media Masterclass')}{' '}<br />
                <span style={{ color: GLDT }}>{tr('والأداء الإعلامي', '& On-Air Performance')}</span>
              </h1>

              <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 560, marginTop: 16, lineHeight: 1.85 }}>
                {tr(
                  'برنامج تدريبي يأخذك من تأسيس الحضور والإلقاء إلى قيادة المؤسسة الإعلامية: 10 محطات متسلسلة، 8 مشاريع مصوَّرة في محفظتك، وفيلم إعلامي مكتمل كمشروع تخرّج — بشهادة معتمدة من وجيز.',
                  'A training programme that takes you from building presence and delivery all the way to leading a media organisation: 10 sequential stations, 8 filmed projects for your portfolio and a finished media film as your graduation project — with a certificate accredited by Wajeez.',
                )}
              </p>

              {/* feature cards 2×2 */}
              <div className="masar-hero-facts" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10, marginTop: 24, maxWidth: 500 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '10px 13px', borderRadius: 11, fontFamily: F, fontSize: 13, color: LT }}>
                  <Layers size={14} color={GLD} strokeWidth={2} style={{ flexShrink: 0 }} />
                  <b style={{ fontFamily: FP, color: OFF, fontWeight: 700 }}>10</b> {tr('محطات تدريبية متسلسلة', 'sequential training stations')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '10px 13px', borderRadius: 11, fontFamily: F, fontSize: 13, color: LT }}>
                  <Clock size={14} color={GLD} strokeWidth={2} style={{ flexShrink: 0 }} />
                  <b style={{ fontFamily: FP, color: OFF, fontWeight: 700 }}>{heroHours}</b> {tr('ساعة تدريبية مكثفة', 'hours of intensive training')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgba(255,193,7,.11)', border: `1px solid ${GL}`, padding: '10px 13px', borderRadius: 11, fontFamily: F, fontSize: 13, color: GLDT, fontWeight: 700 }}>
                  <CheckCircle2 size={14} color={GLD} strokeWidth={2} style={{ flexShrink: 0 }} />
                  <b style={{ fontFamily: FP, fontSize: 19, color: GLDT, fontWeight: 900, lineHeight: 1 }}>8</b> {tr('مشاريع تطبيقية مصوَّرة', 'filmed hands-on projects')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '10px 13px', borderRadius: 11, fontFamily: F, fontSize: 13, color: LT }}>
                  <MapPin size={14} color={GLD} strokeWidth={2} style={{ flexShrink: 0 }} />
                  {tr('حضوري في الاستوديو أو أونلاين (Online LIVE)', 'In the studio or live online (Online LIVE)')}
                </span>
              </div>

              {/* wajeez badge */}
              <a href="https://wajeez.com" target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18, background: 'var(--elam-glass)', border: '1px solid rgba(255,193,7,.18)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderRadius: 14, padding: '12px 16px', maxWidth: 500, textDecoration: 'none', transition: 'border-color .2s' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(255,193,7,.42)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,193,7,.18)')}>
                <div style={{ flexShrink: 0, width: 38, height: 38, borderRadius: 8, background: '#fff', display: 'grid', placeContent: 'center', padding: 4 }}>
                  <img src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <div>
                  <div style={{ fontFamily: F, fontSize: 13, fontWeight: 700, color: OFF }}>{tr('شريك الاعتماد الرسمي — تطبيق وجيز', 'Official accreditation partner — the Wajeez app')}</div>
                  <div style={{ fontFamily: F, fontSize: 11.5, color: MUT }}>{tr('أكبر مكتبة صوتية وبودكاست في الشرق الأوسط', 'The largest audio and podcast library in the Middle East')}</div>
                </div>
              </a>

              {/* CTAs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
                <button onClick={scrollToCheckout}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: GLD, color: '#0f172a', fontFamily: F, fontWeight: 800, fontSize: 15, padding: '13px 26px', borderRadius: 12, border: 'none', cursor: 'pointer', boxShadow: '0 6px 20px rgba(255,193,7,.22)' }}>
                  {tr('احجز مقعدك في الماستركلاس', 'Book your seat in the Masterclass')} <Fwd size={14} />
                </button>
                <a href="#tree"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgb(var(--k-w) / .05)', border: `1px solid ${CBR}`, color: OFF, fontFamily: F, fontWeight: 700, fontSize: 15, padding: '13px 26px', borderRadius: 12, textDecoration: 'none' }}>
                  {tr('استكشف المنهج', 'Explore the curriculum')} <Fwd size={14} />
                </a>
              </div>
            </div>

            {/* hero shot */}
            <div className="elam-hero-shot" style={{ position: 'relative', maxWidth: 380, marginInline: 'auto', width: '100%' }}>
              <div style={{ position: 'absolute', inset: '-14% -10% -8%', borderRadius: 40, background: 'radial-gradient(ellipse at 50% 40%, rgba(255,193,7,.22), transparent 68%)', filter: 'blur(8px)', zIndex: -1 }} />
              <div style={{ position: 'relative', borderRadius: 26, overflow: 'hidden', border: `1px solid ${GL}`, aspectRatio: '3/4', boxShadow: `0 34px 90px ${sink(.5)}` }}>
                <img src={coverMasar} alt={tr('ماستركلاس المسار الإعلامي', 'Media Track Masterclass')} fetchPriority="high"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 20%', display: 'block' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,37,51,.95) 0%, rgba(26,37,51,.32) 30%, transparent 58%)' }} />
                <span style={{ position: 'absolute', top: 18, insetInlineStart: 18, zIndex: 3, display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(26,37,51,.74)', backdropFilter: 'blur(6px)', border: `1px solid ${GL}`, color: GLD, fontSize: 11.5, fontWeight: 700, fontFamily: F, padding: '7px 13px', borderRadius: 999 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: GLD }} />
                  {tr('تصوير داخل استوديو الإنتاج', 'Filmed in our production studio')}
                </span>
                <div style={{ position: 'absolute', inset: 'auto 0 0 0', zIndex: 3, padding: '22px 22px 24px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <span style={{ fontFamily: FP, fontSize: 38, fontWeight: 700, color: GLD, lineHeight: .95 }}>8</span>
                    <span style={{ fontFamily: F, fontSize: 12.5, color: PHOTO_LT, marginTop: 4, display: 'block' }}>{tr('مشاريع مصوَّرة · محفظة التخرج', 'filmed projects · graduation portfolio')}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 34 }}>
                    {Array.from({ length: 9 }, (_, i) => (
                      <span key={i} className="elam-vu-bar" style={{ animationDelay: `${i * 0.11}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §02 FOR WHOM — 9-item audience checkmark grid
      ═══════════════════════════════════════ */}
      <section className="sec" style={{ padding: '96px 0', borderTop: `1px solid ${CBR}` }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GS, border: `1px solid ${GL}`, color: GLDT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD }} />
              {tr('هذا المسار لك', 'This track is for you')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, letterSpacing: -.5, margin: '18px 0 0', color: OFF }}>
              {tr('هذه الرحلة لك إذا كنت تريد أن', 'This journey is for you if you want to')} <span style={{ color: GLDT }}>...</span>
            </h2>
          </div>
          <div className="elam-aud-grid masar-audience-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 880, margin: '0 auto' }}>
            {AUDIENCE_ITEMS[lang].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 13, background: CARD, border: `1px solid ${CBR}`, borderRadius: 14, padding: '16px 18px' }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: GLD, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                  <CheckCircle2 size={13} color="#1A1206" strokeWidth={2.5} />
                </span>
                <span style={{ fontFamily: F, fontSize: 14, color: LT, lineHeight: 1.75 }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §03 PORTFOLIO — cream section (identical structure to Soti)
      ═══════════════════════════════════════ */}
      <section className="sec sec--cream" style={{ padding: '96px 0' }}>
        <div className="geo geo--halftone" style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }} />
        <div style={{ ...WRP, position: 'relative', zIndex: 3 }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(138,98,0,.09)', border: '1px solid rgba(138,98,0,.28)', color: '#8A6200', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>{tr('محفظة الأعمال', 'Portfolio')}</span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, letterSpacing: -.5, margin: '18px 0 0', color: INK }}>
              {tr(
                <>تتخرّج <span style={{ color: '#8A6200' }}>بمحفظة</span> لا بشهادة</>,
                <>You graduate with a <span style={{ color: '#8A6200' }}>portfolio</span>, not just a certificate</>,
              )}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: INK2, maxWidth: 680, marginTop: 14, marginInline: 'auto', lineHeight: 1.8 }}>
              {tr(
                'أصحاب العمل لا يسألون عن شهادتك، بل يطلبون أن يشاهدوا أعمالك. هذه محفظتك عند إتمام الماستركلاس.',
                'Employers don’t ask about your certificate — they ask to see your work. This is the portfolio you’ll have when you finish the Masterclass.',
              )}
            </p>
          </div>

          {/* portfolio table */}
          <div style={{ background: '#fff', border: '1px solid rgba(24,32,47,.10)', borderRadius: 22, boxShadow: '0 22px 60px rgba(24,32,47,.12)', overflow: 'hidden' }}>
            <div style={{ padding: '24px 28px', borderBottom: '1px solid rgba(24,32,47,.10)', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: F, fontWeight: 800, fontSize: 20, color: INK }}>{tr('محفظتك الإعلامية', 'Your media portfolio')}</div>
                <div style={{ fontFamily: F, fontSize: 13, color: INK2, marginTop: 3 }}>{tr('ثمانية مشاريع مصوَّرة من المحطات، ومشروع التخرّج — فيلم إعلامي مكتمل', 'Eight filmed projects from the stations, plus your graduation project — a finished media film')}</div>
              </div>
              <span style={{ fontFamily: FP, fontSize: 13, fontWeight: 700, color: '#8A6200', border: '1px solid rgba(138,98,0,.32)', background: 'rgba(138,98,0,.07)', padding: '7px 15px', borderRadius: 999, whiteSpace: 'nowrap' }}>{tr('8 مشاريع', '8 projects')}</span>
            </div>
            {PORTFOLIO.map((trk, i) => (
              <div key={trk.n} className="masar-portfolio-row" style={{
                display: 'grid', gridTemplateColumns: '44px 1fr 108px 130px', gap: 14, alignItems: 'center',
                padding: '13px 28px', borderBottom: '1px solid rgba(24,32,47,.10)',
                background: trk.hot ? 'rgba(255,193,7,.10)' : 'transparent',
                transition: 'background .2s',
              }}>
                <span style={{ fontFamily: FP, fontSize: 12.5, fontWeight: 700, color: trk.hot ? '#8A6200' : INK2 }}>{trk.n}</span>
                <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 700, color: trk.hot ? '#8A6200' : INK, lineHeight: 1.5 }}>{trk.title[lang]}</span>
                <span style={{ fontFamily: F, fontSize: 11.5, color: INK2, border: '1px solid rgba(24,32,47,.10)', background: 'rgba(24,32,47,.035)', padding: '3px 11px', borderRadius: 999, textAlign: 'center', whiteSpace: 'nowrap' }}>{trk.kind[lang]}</span>
                <span style={{ color: trk.hot ? 'rgba(138,98,0,.78)' : 'rgba(138,98,0,.34)', height: 26, display: 'block' }}
                  dangerouslySetInnerHTML={{ __html: waveThumb(50 + i) }} />
              </div>
            ))}
            {/* graduation row */}
            <div className="masar-portfolio-row" style={{ display: 'grid', gridTemplateColumns: '44px 1fr 108px 130px', gap: 14, alignItems: 'center', padding: '14px 28px', background: 'linear-gradient(90deg, rgba(255,193,7,.24), rgba(255,193,7,.08))', borderTop: '1px solid rgba(138,98,0,.28)' }}>
              <span style={{ fontFamily: FP, fontSize: 15, fontWeight: 700, color: '#8A6200' }}>★</span>
              <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: '#8A6200' }}>{tr('مشروع التخرّج · فيلم إعلامي مكتمل', 'Graduation project · A finished media film')}</span>
              <span style={{ fontFamily: F, fontSize: 11.5, color: '#8A6200', border: '1px solid rgba(138,98,0,.32)', background: 'rgba(138,98,0,.08)', padding: '3px 11px', borderRadius: 999, textAlign: 'center' }}>{tr('التخرّج', 'Graduation')}</span>
              <span style={{ color: 'rgba(138,98,0,.9)', height: 26, display: 'block' }}
                dangerouslySetInnerHTML={{ __html: waveThumb(999) }} />
            </div>
            <div style={{ padding: '20px 28px', borderTop: '1px solid rgba(24,32,47,.10)', fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8 }}>
              {tr(
                <><strong style={{ color: INK }}>الأعمال المميّزة بالذهبي</strong> هي الأكثر أثراً في السوق: التقرير الميداني يثبت قدرتك في العمل الحقيقي، والفيلم الإعلامي أثقل قطعة في محفظتك، وحلقة البودكاست دليلٌ على تعدّد أدواتك الإعلامية.</>,
                <><strong style={{ color: INK }}>The pieces highlighted in gold</strong> carry the most weight in the market: the field report proves you can do the real job, the media film is the strongest piece in your portfolio, and the podcast episode shows the range of your media skills.</>,
              )}
            </div>
          </div>

          {/* outcome cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18, marginTop: 40 }}>
            {OUTCOMES.map(oc => (
              <div key={oc.n} style={{ background: 'rgba(24,32,47,.06)', border: '1px solid rgba(24,32,47,.10)', borderRadius: 18, padding: '30px 26px' }}>
                <span style={{ display: 'block', fontFamily: FP, fontSize: 44, fontWeight: 700, lineHeight: 1, color: '#8A6200', opacity: .28 }}>{oc.n}</span>
                <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid rgba(24,32,47,.10)', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, insetInlineStart: 0, width: 32, height: 3, background: '#8A6200', borderRadius: 2 }} />
                  <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 18, lineHeight: 1.5, color: INK, marginBottom: 10 }}>{oc.title[lang]}</h4>
                  <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8 }}>{oc.desc[lang]}</p>
                </div>
              </div>
            ))}
          </div>

          {/* wajeez strip */}
          <div style={{ marginTop: 40, border: '1px solid rgba(30,122,133,.40)', borderRadius: 20, background: 'linear-gradient(150deg, rgba(30,122,133,.10), rgba(24,32,47,.04) 56%)', padding: 'clamp(22px,3vw,34px)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', marginBottom: 22 }}>
              <div style={{ flexShrink: 0, width: 54, height: 54, borderRadius: 12, background: '#fff', display: 'grid', placeContent: 'center', padding: 7 }}>
                <img src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <div>
                <h3 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(17px,2.2vw,22px)', lineHeight: 1.35, margin: 0, color: INK }}>
                  {tr(
                    <>من متدرّب <span style={{ color: '#1e7a85' }}>إلى إعلامي معتمد من وجيز</span></>,
                    <>From trainee <span style={{ color: '#1e7a85' }}>to Wajeez-accredited media professional</span></>,
                  )}
                </h3>
                <p style={{ fontFamily: F, fontSize: 13.5, color: INK2, marginTop: 5 }}>
                  {tr(
                    'وجيز — أكبر مكتبة صوتية وبودكاست في الشرق الأوسط — هي جهة الاعتماد الرسمية للمسار.',
                    'Wajeez — the largest audio and podcast library in the Middle East — is the track’s official accreditation body.',
                  )}
                </p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              {(isEn ? [
                { n:'STEP 01', t:'Graduate with a professional portfolio', d:'Eight filmed projects and a finished media film — built to the standards media organisations hire by.' },
                { n:'STEP 02', t:'Your work gets a technical review',     d:'You submit your projects for technical review and receive specific feedback before final delivery.' },
                { n:'STEP 03', t:'Certificate accredited by Wajeez',      d:'Complete the track and receive a Kaseet Academy certificate accredited by the Wajeez app.' },
              ] : [
                { n:'STEP 01', t:'تتخرّج بمحفظة احترافية', d:'ثمانية مشاريع مصوَّرة وفيلم إعلامي مكتمل — مبنيّ على مواصفات القبول في المؤسسات الإعلامية.' },
                { n:'STEP 02', t:'تُقيَّم أعمالك فنياً',   d:'تُسلّم مشاريعك للمراجعة الفنية وتصلك ملاحظات محدّدة قبل التسليم النهائي.' },
                { n:'STEP 03', t:'شهادة معتمدة من وجيز',   d:'باجتيازك المسار تحصل على شهادة كاسيت أكاديمي المعتمدة من تطبيق وجيز.' },
              ]).map(({ n, t, d }) => (
                <div key={n} style={{ background: 'rgba(24,32,47,.05)', border: '1px solid rgba(24,32,47,.09)', borderRadius: 12, padding: '16px 15px' }}>
                  <div style={{ fontFamily: FP, fontSize: 11, fontWeight: 700, color: '#1e7a85', letterSpacing: 1.2, marginBottom: 7 }}>{n}</div>
                  <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 15, marginBottom: 6, color: INK, lineHeight: 1.5 }}>{t}</h4>
                  <p style={{ fontFamily: F, fontSize: 12.5, color: INK2, lineHeight: 1.75 }}>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §04 CURRICULUM — 10 محطات
      ═══════════════════════════════════════ */}
      <section id="tree" className="sec sec--tree" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999, boxShadow: '0 6px 22px rgba(255,193,7,.2)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
              {tr('منهج الماستركلاس', 'Masterclass curriculum')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, letterSpacing: -.5, margin: '18px 0 0', color: OFF }}>
              {tr('الطريق من الحضور', 'From presence')} <span style={{ color: GLDT }}>{tr('إلى القيادة الإعلامية', 'to media leadership')}</span>
            </h2>
            <p style={{ fontFamily: F, fontSize: 16.5, color: MUT, maxWidth: 680, marginTop: 14, marginInline: 'auto', lineHeight: 1.8 }}>
              {tr(
                'عشر محطات على ثلاث مراحل، مُختَمة بفيلم إعلامي مكتمل كمشروع التخرّج. كلّ محطة إلزامية وبترتيب مقصود.',
                'Ten stations across three phases, capped by a finished media film as your graduation project. Every station is compulsory and comes in a deliberate order.',
              )}
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', maxWidth: 900, margin: '0 auto 18px' }}>
            <button onClick={handleExpandAll}
              style={{ background: CARD, border: `1px solid ${CBR}`, color: MUT, fontFamily: F, fontSize: 13, fontWeight: 700, padding: '9px 18px', borderRadius: 999, cursor: 'pointer' }}>
              {expandAll ? tr('إغلاق جميع المحاور', 'Collapse all modules') : tr('فتح جميع المحاور', 'Expand all modules')}
            </button>
          </div>

          {PHASE_BANDS.map(band => (
            <div key={band.label.ar} style={{ maxWidth: 900, margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '4px 0', margin: '18px 0 12px' }}>
                <div style={{ flex: 1, height: 1, background: CBR }} />
                <span className="masar-phase-label" style={{ fontFamily: F, fontSize: 12.5, fontWeight: 700, color: MUT, whiteSpace: 'nowrap' }}>
                  {band.label[lang]} · <span style={{ color: band.color }}>{band.sub[lang]}</span>
                </span>
                <div style={{ flex: 1, height: 1, background: CBR }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {STATIONS.slice(band.from, band.to).map((s, localI) => {
                  const globalI = band.from + localI;
                  return <StationItem key={s.n} s={s} open={isOpen(globalI)} onToggle={() => toggle(globalI)} />;
                })}
              </div>
            </div>
          ))}

          {/* graduation box */}
          <div style={{ maxWidth: 900, margin: '32px auto 0', background: `linear-gradient(160deg, rgba(255,193,7,.16), ${CARD} 54%)`, border: `1px solid ${GLD}`, borderRadius: 20, padding: '32px 30px', boxShadow: `0 0 0 1px rgba(255,193,7,.18), 0 26px 70px ${sink(.4)}` }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
                <div style={{ flexShrink: 0, width: 52, height: 52, borderRadius: 15, background: GLD, color: '#1A1206', display: 'grid', placeContent: 'center', fontSize: 22, boxShadow: '0 10px 26px rgba(255,193,7,.32)' }}>★</div>
                <div>
                  <h3 style={{ fontFamily: F, fontWeight: 800, fontSize: 22, lineHeight: 1.4, margin: 0, color: OFF }}>{tr('مشروع التخرّج — الفيلم الإعلامي المكتمل', 'Graduation project — the finished media film')}</h3>
                  <p style={{ fontFamily: F, fontSize: 14, color: LT, marginTop: 8, maxWidth: 540, lineHeight: 1.8 }}>
                    {tr(
                      'بعد إتمام المحطات العشر تبدأ مرحلة الإنتاج الفعلي. ليست واجبات دراسية، بل تجربة تصوير واستوديو حقيقية تخرج منها بفيلم إعلامي احترافي جاهز للعرض والسوق.',
                      'Once you complete all ten stations, real production begins. This isn’t homework — it’s a genuine filming and studio experience that leaves you with a professional media film ready to screen and pitch.',
                    )}
                  </p>
                </div>
              </div>
              <span style={{ fontFamily: F, fontSize: 12.5, fontWeight: 700, color: GLDT, background: sink(.3), border: `1px solid ${GL}`, padding: '7px 14px', borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0 }}>
                {tr('إنتاج داخل الاستوديو', 'Produced in the studio')}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {(isEn ? [
                { n:'01', t:'Choosing the topic and writing the script', d:'Pick your film’s topic and build the full script with your trainer.' },
                { n:'02', t:'Field and studio filming',                  d:'Shoot your film’s scenes under the direct supervision of your trainer and the technical team.' },
                { n:'03', t:'Editing and final cut',                     d:'Assemble the scenes and finish the film to professional broadcast standards.' },
                { n:'★',  t:'Delivery and screening for the panel',      d:'Screen your film to a panel of trainers and receive your assessment and certificate.' },
              ] : [
                { n:'01', t:'اختيار الموضوع وكتابة السيناريو', d:'تحديد موضوع الفيلم وبناء السيناريو الكامل مع المدرّب.' },
                { n:'02', t:'التصوير الميداني والاستوديو',       d:'تصوير مشاهد الفيلم بإشراف مباشر من المدرّب والفريق التقني.' },
                { n:'03', t:'المونتاج والإخراج النهائي',         d:'تجميع المشاهد وإخراج الفيلم بمعايير البثّ الاحترافي.' },
                { n:'★',  t:'التسليم والعرض أمام لجنة التقييم',  d:'عرض الفيلم على لجنة مدربين وتلقّي التقييم والشهادة.' },
              ]).map(({ n, t, d }) => (
                <div key={n} style={{ background: sink(.24), border: `1px solid ${CBR}`, borderRadius: 14, padding: '16px 15px' }}>
                  <div style={{ fontFamily: FP, fontSize: 11.5, fontWeight: 700, color: GLDT, letterSpacing: 1, marginBottom: 6 }}>{tr('الجلسة', 'Session')} {n}</div>
                  <div style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, marginBottom: 6, color: OFF }}>{t}</div>
                  <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, lineHeight: 1.7 }}>{d}</div>
                </div>
              ))}
            </div>
            <p style={{ fontFamily: F, fontSize: 14, color: LT, marginTop: 20, lineHeight: 1.8 }}>
              <strong style={{ color: GLDT }}>{tr('المخرج النهائي:', 'Final output:')}</strong>{' '}
              {tr(
                'فيلم إعلامي مكتمل (وثائقي قصير أو تقرير موسّع) مُنتَج ومُخرَج بالكامل، ليكون أقوى قطعة في محفظتك أمام أصحاب العمل.',
                'A finished media film (a short documentary or an extended report), fully produced and directed — the strongest piece in your portfolio for employers.',
              )}
            </p>
          </div>

          <div style={{ textAlign: 'center', marginTop: 34 }}>
            <button onClick={scrollToCheckout}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: GLD, color: '#1A1206', fontFamily: F, fontWeight: 800, fontSize: 15.5, padding: '14px 30px', borderRadius: 999, border: 'none', cursor: 'pointer', boxShadow: '0 10px 30px rgba(255,193,7,.24)' }}>
              {tr('احجز مقعدك في الماستركلاس', 'Book your seat in the Masterclass')} <Fwd size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §05 MODES — أسلوب الدراسة + الفوج
      ═══════════════════════════════════════ */}
      <section className="sec sec--modes" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GS, border: `1px solid ${GL}`, color: GLDT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD }} />
              {tr('أسلوب الدراسة', 'Study format')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
              {tr('اختر', 'Choose')} <span style={{ color: GLDT }}>{tr('أسلوب تعلّمك', 'how you learn')}</span>
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 620, marginTop: 14, marginInline: 'auto' }}>
              {tr('نفس المنهج، ونفس المدرّبين، ونفس مستوى التدريب — اختر الطريقة التي تناسبك.', 'Same curriculum, same trainers, same standard — choose the format that suits you.')}
            </p>
          </div>

          <div className="elam-modes-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 52 }}>

            {/* حضوري */}
            <div style={{ background: CARD, border: `1px solid rgba(255,193,7,.22)`, borderRadius: 20, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: 'clamp(22px,2.5vw,28px)', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: GLD, display: 'grid', placeContent: 'center', flexShrink: 0, boxShadow: '0 6px 16px rgba(255,193,7,.28)' }}>
                    <MapPin size={18} color="#1A1206" strokeWidth={2.2} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15.5, color: OFF }}>{tr('حضوري — استوديو كاسيت', 'In-person — Kaseet studio')}</div>
                    <div style={{ fontFamily: F, fontSize: 12, color: MUT, marginTop: 2 }}>{tr('حضور فعلي في عمّان', 'Attend in person in Amman')}</div>
                  </div>
                </div>
                <ul style={{ listStyle: 'none', display: 'grid', gap: 9, margin: 0, padding: 0 }}>
                  {(isEn ? [
                    'Hands-on training inside Kaseet’s production studio',
                    'Filming, practice and instant feedback from your trainer',
                    'Work directly with real production equipment and settings',
                    'Interact with trainers and fellow trainees',
                  ] : [
                    'تدريب مباشر داخل استوديو الإنتاج في كاسيت',
                    'تصوير وتطبيق وتصحيح فوري مع المدرّب',
                    'تعامل مباشر مع المعدات وبيئة الإنتاج الحقيقية',
                    'تفاعل مع المدرّبين وزملاء المسار',
                  ]).map(item => (
                    <li key={item} style={{ display: 'flex', gap: 10, fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.7 }}>
                      <span style={{ color: GLDT, fontSize: 14, marginTop: 3, flexShrink: 0 }}>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div style={{ borderTop: `1px solid rgba(255,193,7,.18)`, background: 'rgba(255,193,7,.05)', padding: '16px clamp(18px,2.5vw,24px)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD, flexShrink: 0 }} />
                  <span style={{ fontFamily: F, fontSize: 11.5, fontWeight: 700, color: GLDT, letterSpacing: .5 }}>{tr('الدفعات القادمة', 'Upcoming cohorts')}</span>
                </div>
                <NextCohort list={live.upcoming.onsite} running={live.running.onsite} color={GLD} onBook={bookCohort('onsite')} />
              </div>
            </div>

            {/* مباشر تفاعلي */}
            <div style={{ background: CARD, border: `1px solid rgba(103,232,249,.22)`, borderRadius: 20, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: 'clamp(22px,2.5vw,28px)', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#67e8f9', display: 'grid', placeContent: 'center', flexShrink: 0, boxShadow: '0 6px 16px rgba(103,232,249,.22)' }}>
                    <Wifi size={18} color="#1A1206" strokeWidth={2.2} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15.5, color: OFF }}>{tr('مباشر تفاعلي (Online LIVE)', 'Live online (Online LIVE)')}</div>
                    <div style={{ fontFamily: F, fontSize: 12, color: MUT, marginTop: 2 }}>{tr('من أي مكان في العالم العربي', 'From anywhere in the Arab world')}</div>
                  </div>
                </div>
                <ul style={{ listStyle: 'none', display: 'grid', gap: 9, margin: 0, padding: 0 }}>
                  {(isEn ? [
                    'Real-time live sessions with your trainer',
                    'Individual practice and feedback during training',
                    'Session recordings available for review',
                    'Graduation project under direct supervision from the production team',
                  ] : [
                    'جلسات مباشرة مع المدرّب في الوقت الفعلي',
                    'تطبيق وتقييم فردي أثناء التدريب',
                    'تسجيلات الجلسات متاحة للمراجعة',
                    'مشروع التخرّج بإشراف مباشر مع فريق الإنتاج',
                  ]).map(item => (
                    <li key={item} style={{ display: 'flex', gap: 10, fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.7 }}>
                      <span style={{ color: CYAN, fontSize: 14, marginTop: 3, flexShrink: 0 }}>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div style={{ borderTop: `1px solid rgba(103,232,249,.18)`, background: 'rgba(103,232,249,.05)', padding: '16px clamp(18px,2.5vw,24px)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#67e8f9', flexShrink: 0 }} />
                  <span style={{ fontFamily: F, fontSize: 11.5, fontWeight: 700, color: CYAN, letterSpacing: .5 }}>{tr('الدفعات القادمة', 'Upcoming cohorts')}</span>
                </div>
                <NextCohort list={live.upcoming.live} running={live.running.live} color="#67e8f9" onBook={bookCohort('live')} />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §06 TRAINERS — circular avatar cards (identical to Soti)
      ═══════════════════════════════════════ */}
      <section className="sec sec--trainers" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
              {tr('خبراء ماستركلاس الإعلام', 'Media Masterclass experts')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
              {tr('مَن يُرشدك في', 'Who guides you')} <span style={{ color: GLDT }}>{tr('هذا المسار؟', 'on this track?')}</span>
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 620, marginTop: 14, marginInline: 'auto' }}>
              {tr(
                'إعلاميون ومدرّبون من داخل بيئة العمل الحقيقية — يمنحونك خبرة الكاميرا والاستوديو وتوجيه الأداء طوال رحلتك التدريبية.',
                'Media professionals and trainers from inside the industry — bringing camera, studio and performance coaching to every step of your training.',
              )}
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginTop: 52 }}>
            {TRAINERS.map(t => (
              <article key={t.id} style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: 'clamp(22px,2.5vw,30px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="tr-ava">
                    <img src={t.img} alt={t.name[lang]} style={{ objectPosition: t.imgPosition }} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 18, color: OFF }}>{t.name[lang]}</div>
                    <div style={{ fontFamily: F, fontSize: 12.5, color: GLDT, marginTop: 4, lineHeight: 1.5 }}>{t.role[lang]}</div>
                  </div>
                </div>
                <p style={{ fontFamily: F, fontSize: 13.5, color: MUT, lineHeight: 1.85, flex: 1 }}>{t.bio[lang]}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {t.chips[lang].map(c => (
                    <span key={c} style={{ fontFamily: F, fontSize: 12, color: LT, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '4px 11px', borderRadius: 999 }}>{c}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 34 }}>
            <a href={WA_TRACK} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: CARD, color: OFF, border: `1px solid ${CBR}`, fontFamily: F, fontWeight: 700, fontSize: 15, padding: '13px 28px', borderRadius: 999, textDecoration: 'none' }}>
              {tr('اسأل عن المدرّبين', 'Ask about the trainers')} <Fwd size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §07 CHECKOUT — interactive pricing card (identical to Soti)
      ═══════════════════════════════════════ */}
      {/* ⑦ التسجيل والدفع */}
      <section id="checkout" className="sec sec--access" style={{ padding: '96px 0', scrollMarginTop: 80 }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display:'inline-flex', alignItems:'center', gap:8, background:GS, border:`1px solid ${GL}`, color:GLDT, fontFamily:F, fontSize:12.5, fontWeight:700, padding:'6px 15px', borderRadius:999 }}>
              <span style={{ width:5, height:5, borderRadius:'50%', background:GLD }} />
              {tr('خطوتك نحو الإعلام', 'Your step into media')}
            </span>
            <h2 style={{ fontFamily:F, fontWeight:800, fontSize:'clamp(28px,4.4vw,44px)', lineHeight:1.35, margin:'18px 0 0', color:OFF }}>
              {tr('استثمر في', 'Invest in')} <span style={{ color:GLDT }}>{tr('مستقبلك الإعلامي', 'your media future')}</span>
            </h2>
          </div>

          {/* ── اختيار المسار ── */}
          <div style={{ display:'flex', justifyContent:'center', gap:12, marginBottom:36, flexWrap:'wrap' }}>
            {(['onsite', 'live'] as const).map(mode => {
              const sel = checkoutMode === mode;
              return (
                <button key={mode} onClick={() => setCheckoutMode(mode)}
                  style={{ fontFamily:F, fontWeight:700, fontSize:15, padding:'12px 28px', borderRadius:12, border:`2px solid ${sel ? GLD : CBR}`, background:sel ? GS : 'transparent', color:sel ? GLDT : MUT, cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}>
                  {mode === 'onsite' ? <><MapPin size={15} /> {tr('حضوري', 'In-person')}</> : <><Wifi size={15} /> {tr('مباشر أونلاين', 'Live online')}</>}
                </button>
              );
            })}
          </div>

          <div style={{ maxWidth:600, marginInline:'auto', background:'var(--elam-panel)', border:`1px solid ${GL}`, borderRadius:26, padding:'clamp(24px,3.5vw,36px)', boxShadow:'0 0 0 1px rgba(255,193,7,.12), 0 34px 70px rgb(13 11 20 / calc(.45 * var(--elam-k, 1)))' }}>
            {/* السعر */}
            <div style={{ textAlign:'center', marginBottom:28 }}>
              <span style={{ fontFamily:FP, fontWeight:800, fontSize:56, color:GLDT }}>
                {checkoutMode === 'onsite' ? priceJOD : priceUSD}
              </span>
              <span style={{ fontFamily:F, fontWeight:600, fontSize:18, color:MUT, marginInlineStart:8 }}>
                {checkoutMode === 'onsite' ? tr('دينار أردني', 'JOD') : tr('دولار أمريكي', 'USD')}
              </span>
              <LocalPrice jod={checkoutMode === 'onsite' ? priceJOD : null} usd={checkoutMode === 'live' ? priceUSD : null} style={{ display:'block', marginTop:6, fontSize:14, color:MUT, opacity:1 }} />
            </div>

            {/* المميزات */}
            {(isEn ? (checkoutMode === 'onsite' ? [
              '10 sequential training stations',
              '8 filmed media projects',
              'Certificate accredited by the Wajeez app',
              'A finished media film in your portfolio',
              'Recorded inside our production studio',
            ] : [
              '10 sequential training stations',
              '8 filmed media projects',
              'Certificate accredited by the Wajeez app',
              'A finished media film in your portfolio',
              'Live interactive online sessions',
            ]) : (checkoutMode === 'onsite' ? [
              '10 محطات تدريبية متسلسلة',
              '8 مشاريع إعلامية مصوَّرة',
              'شهادة معتمدة من تطبيق وجيز',
              'فيلم إعلامي مكتمل في محفظتك',
              'تسجيل داخل استوديو الإنتاج',
            ] : [
              '10 محطات تدريبية متسلسلة',
              '8 مشاريع إعلامية مصوَّرة',
              'شهادة معتمدة من تطبيق وجيز',
              'فيلم إعلامي مكتمل في محفظتك',
              'جلسات تفاعلية مباشرة أونلاين',
            ])).map((feat, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:10, background:'rgb(var(--k-w) / .03)', border:`1px solid ${CBR}`, borderRadius:10, padding:'10px 14px', marginBottom:8 }}>
                <CheckCircle2 size={15} color={GLD} strokeWidth={2.5} />
                <span style={{ fontFamily:F, fontSize:14, color:LT }}>{feat}</span>
              </div>
            ))}

            {/* إمكانية التقسيط — متاحة للمسارين */}
            <div style={{ padding:'14px 18px', borderRadius:12, background:'rgba(255,193,7,0.08)', border:'1px solid rgba(255,193,7,0.22)', margin:'16px 0 22px' }}>
              <p style={{ fontFamily:F, fontSize:13.5, color:GLDT, margin:0, lineHeight:1.7 }}>
                <strong>{tr('إمكانية التقسيط:', 'Pay in instalments:')}</strong>{' '}
                {checkoutMode === 'onsite'
                  ? tr('بإمكانك دفع 50 ديناراً الآن، ثم إكمال باقي المبلغ على دفعات خلال فترة الماستركلاس.', 'Pay JOD 50 now, then spread the rest over instalments during the Masterclass.')
                  : tr('بإمكانك دفع $70 الآن، ثم إكمال باقي المبلغ على دفعتين خلال فترة الماستركلاس.', 'Pay $70 now, then settle the rest in two instalments during the Masterclass.')}
              </p>
            </div>

            {/* زر الحجز — only when this mode has an open cohort in the admin panel */}
            {modeCohort ? (
              <button onClick={() => goCheckout(checkoutMode, modeCohort.id)}
                style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, width:'100%', boxSizing:'border-box', background:GLD, color:'#0f172a', fontFamily:F, fontWeight:800, fontSize:16, padding:'16px 24px', borderRadius:14, border:'none', cursor:'pointer', boxShadow:'0 10px 30px rgba(255,193,7,.28)', marginBottom:14 }}>
                <Lock size={16} />
                {tr('احجز مقعدك', 'Book your seat')} — {checkoutMode === 'onsite' ? tr('ادفع 50 ديناراً الآن', 'pay JOD 50 now') : tr('ادفع $70 الآن', 'pay $70 now')}
                <Fwd size={14} />
              </button>
            ) : (
              <a href={checkoutMode === 'onsite'
                  ? waLink(WA_PHONE_ONSITE, tr('مرحباً، أودّ تسجيل اهتمامي بالدفعة القادمة من ماستركلاس الإعلام الحضوري', 'Hello, I’d like to register my interest in the next in-person cohort of the Media Masterclass'))
                  : waLink(WA_PHONE_LIVE, tr('مرحباً، أودّ تسجيل اهتمامي بالدفعة القادمة من ماستركلاس الإعلام أونلاين', 'Hello, I’d like to register my interest in the next online cohort of the Media Masterclass'))}
                target="_blank" rel="noopener noreferrer"
                style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, width:'100%', boxSizing:'border-box', background:GLD, color:'#0f172a', fontFamily:F, fontWeight:800, fontSize:16, padding:'16px 24px', borderRadius:14, textDecoration:'none', marginBottom:14 }}>
                {tr('الحجز يُفتح قريباً — سجّل اهتمامك', 'Booking opens soon — register your interest')}
                <Fwd size={14} />
              </a>
            )}

            {/* الأمان */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:16, flexWrap:'wrap' }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, fontFamily:F, fontSize:12, color:MUT }}>
                <ShieldCheck size={12} color="currentColor" strokeWidth={2} />
                {tr('معاملة آمنة ومشفّرة 100% عبر Stripe', '100% secure, encrypted payment via Stripe')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §08 CONSULTATION — WhatsApp chat mockup (identical to Soti)
      ═══════════════════════════════════════ */}
      <section className="sec sec--consult" style={{ padding: '0 0 88px' }}>
        <div style={WRP}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: GS, border: `1px solid ${GL}`, color: GLDT, fontFamily: F, fontSize: 12, fontWeight: 700, padding: '5px 15px', borderRadius: 999 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD, flexShrink: 0 }} />
              {tr('استشارة مجانية · دون التزام', 'Free consultation · No commitment')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(24px,3.4vw,36px)', lineHeight: 1.4, color: OFF, margin: '16px 0 10px' }}>
              {tr('قبل أن تسجّل، تحدّث مع', 'Before you enrol, talk to')} <span style={{ color: GLDT }}>{tr('مستشارتك', 'your advisor')}</span>
            </h2>
            <p style={{ fontFamily: F, fontSize: 15.5, color: MUT, lineHeight: 1.75, maxWidth: 520, marginInline: 'auto' }}>
              {tr('جلسة قصيرة على واتساب تُحدَّد فيها نقطة بدايتك — لكلّ مسار مستشارة مخصّصة.', 'A short WhatsApp chat to pinpoint where you should start — each format has its own dedicated advisor.')}
            </p>
          </div>

          {/* advisor toggle */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 28 }}>
            {[
              { mode: 'onsite' as const, label: tr('الحضوري', 'In-person'), img: advisorAya,    name: tr('آية القماز', 'Aya Al-Qammaz') },
              { mode: 'live'   as const, label: tr('المباشر', 'Live online'), img: advisorYaqout, name: tr('ياقوت خشاشنة', 'Yaqout Al-Khashashneh') },
            ].map(({ mode, label, img, name }) => (
              <button key={mode} onClick={() => setCheckoutMode(mode)} style={{
                display: 'flex', alignItems: 'center', gap: 9,
                background: checkoutMode === mode ? GS : 'transparent',
                border: `1px solid ${checkoutMode === mode ? GL : CBR}`,
                borderRadius: 999, paddingBlock: 7, paddingInlineStart: 16, paddingInlineEnd: 10, cursor: 'pointer',
              }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, border: checkoutMode === mode ? `2px solid ${GLD}` : '2px solid transparent' }}>
                  <img src={img} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: checkoutMode === mode ? GLDT : MUT }}>{label}</span>
              </button>
            ))}
          </div>

          {/* WhatsApp chat mockup */}
          {(() => {
            const isOnsite = checkoutMode === 'onsite';
            const advisor = isOnsite
              ? { name: tr('آية القماز', 'Aya Al-Qammaz'), role: tr('مستشارة المسار الحضوري', 'In-person track advisor'), img: advisorAya,
                  msg: tr('أهلاً 👋 أنا آية، مستشارة ماستركلاس الإعلام الحضوري. أخبريني عن طموحك الإعلامي — وأساعدك تختاري نقطة البداية الصح.',
                          'Hi 👋 I’m Aya, advisor for the in-person Media Masterclass. Tell me about your media ambitions and I’ll help you find the right place to start.'),
                  link: WA_AYA_LINK }
              : { name: tr('ياقوت خشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة المسار المباشر', 'Live online track advisor'), img: advisorYaqout,
                  msg: tr('أهلاً 👋 أنا ياقوت، مستشارة ماستركلاس الإعلام المباشر. أخبريني عن طموحك الإعلامي — وأساعدك تختاري نقطة البداية الصح.',
                          'Hi 👋 I’m Yaqout, advisor for the live online Media Masterclass. Tell me about your media ambitions and I’ll help you find the right place to start.'),
                  link: WA_CONSULT };
            return (
              <div style={{ maxWidth: 480, marginInline: 'auto', borderRadius: 20, overflow: 'hidden', boxShadow: `0 24px 64px ${sink(.55)}, 0 0 0 1px rgb(var(--k-w) / 0.07)`, border: '1px solid rgb(var(--k-w) / 0.08)' }}>
                <div style={{ background: '#1F2C34', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, border: '2px solid #25D366' }}>
                    <img src={advisor.img} alt={advisor.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: F, fontWeight: 700, fontSize: 14.5, color: '#E9EEF1', lineHeight: 1.3 }}>{advisor.name}</div>
                    <div style={{ fontFamily: F, fontSize: 12, color: '#8696A0', marginTop: 1 }}>{advisor.role}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#25D366', boxShadow: '0 0 6px #25D366' }} />
                    <span style={{ fontFamily: F, fontSize: 11, color: '#25D366', fontWeight: 600 }}>{tr('متاحة', 'Online')}</span>
                  </div>
                </div>
                <div style={{ background: '#0B141A', padding: '20px 16px 16px', minHeight: 140, position: 'relative' }}>
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '20px 20px', pointerEvents: 'none' }} />
                  <div style={{ position: 'relative', maxWidth: '82%', background: '#1F2C34', borderRadius: '0 14px 14px 14px', padding: '10px 14px 8px', marginRight: 'auto' }}>
                    <div style={{ position: 'absolute', top: 0, right: '100%', width: 0, height: 0, borderStyle: 'solid', borderWidth: '0 8px 8px 0', borderColor: 'transparent #1F2C34 transparent transparent' }} />
                    <p style={{ fontFamily: F, fontSize: 14.5, color: '#E9EEF1', lineHeight: 1.7, margin: 0 }} dir={dir}>{advisor.msg}</p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 5 }}>
                      <span style={{ fontFamily: F, fontSize: 10.5, color: '#8696A0' }}>{tr('الآن', 'now')}</span>
                      <svg width="14" height="9" viewBox="0 0 16 10" fill="none"><path d="M1 5l3.5 3.5L10 1M6 5l3.5 3.5L15 1" stroke="#53BDEB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                  </div>
                </div>
                <a href={advisor.link} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#1F2C34', padding: '10px 12px', textDecoration: 'none', borderTop: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }}>
                  <div style={{ flex: 1, background: '#2A3942', borderRadius: 22, padding: '9px 16px' }}>
                    <span style={{ fontFamily: F, fontSize: 14, color: '#8696A0' }}>{tr('ابدأ المحادثة…', 'Start the chat…')}</span>
                  </div>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 14px rgba(37,211,102,.4)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                  </div>
                </a>
              </div>
            );
          })()}
        </div>
      </section>

      {/* ═══════════════════════════════════════
          §09 FAQs
      ═══════════════════════════════════════ */}
      <section className="sec sec--advisor" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
              {tr('أسئلة متكرّرة', 'FAQs')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
              {tr('قبل أن', 'Before')} <span style={{ color: GLDT }}>{tr('تسأل', 'you ask')}</span>
            </h2>
          </div>
          <div style={{ maxWidth: 840, margin: '48px auto 0' }}>
            {FAQS[lang].map((faq, i) => <FaqItem key={`${lang}-${i}`} q={faq.q} a={faq.a} />)}
          </div>
        </div>
      </section>


      {/* sticky CTA — mobile only */}
      {stickyVisible && (
        <div className="elam-sticky-cta" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, padding: '10px 16px 16px', paddingBottom: 'max(16px, env(safe-area-inset-bottom))', background: 'var(--elam-sticky)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderTop: '1px solid rgb(var(--k-w) / 0.08)' }}>
          <button
            onClick={scrollToCheckout}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, width: '100%', boxSizing: 'border-box', background: GLD, color: '#0f172a', fontFamily: F, fontWeight: 800, fontSize: 15, padding: '14px 20px', borderRadius: 14, border: 'none', cursor: 'pointer', boxShadow: '0 6px 20px rgba(255,193,7,.28)' }}>
            <Lock size={15} />
            {tr('احجز مقعدك في الماستركلاس', 'Book your seat in the Masterclass')}
            <Fwd size={14} />
          </button>
        </div>
      )}
      <style>{`@media (min-width:769px) { .elam-sticky-cta { display:none !important; } }`}</style>
    </div>
  );
}
