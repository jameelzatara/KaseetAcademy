/**
 * صفحة ماستركلاس التعليق والأداء الصوتي — كاسيت أكاديمي
 */
import { useState, useEffect } from 'react';
import { usePageMeta } from '../hooks/usePageMeta';
import { ChevronDown, ArrowLeft, ArrowRight, MapPin, Wifi, Home, Layers, Clock, Mic, Target, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import { GOLD, OFF, F, FP, INNER, waLink } from './shared/coursePageHelpers';
import { voiceMasterclassAmounts, masterclassCheckoutUrl } from '../lib/masterclassCheckout';
import { useMasterclassLive, type MasterclassCohort } from '../hooks/useMasterclassLive';
import NextCohort from './shared/MasterclassNextCohort';
import LocalPrice from '../components/LocalPrice';
import ReelsSection from '../components/ReelsSection';
import { Gold } from '../components/SectionHeader';
import { useLang, pick, type Bi } from '@/i18n/LanguageContext';
import wajeezLogo   from '@assets/optimized/wajeez-logo-96.webp';
import heroShot     from '@assets/optimized/auto/voiceover-track1_1785854995070.webp';
import trainerYasar from '@assets/optimized/auto/المدربة_يسار_عبده_1785855126478.webp';
import trainerOmar  from '@assets/trainer-omar_1785692015818.jpg';
import trainerRana  from '@assets/optimized/trainer-rana-studio.webp';
import advisorImg   from '@assets/optimized/auto/ياقوت_الخشاشنة_المستشارة_1785852509109.webp';
import advisorAyaImg from '@assets/optimized/auto/0_اية_القماز_1786476075148.webp';

/* ── reel IDs ────────────────────────────────────── */
const SOTI_REEL_URLS = [
  'https://www.instagram.com/reel/DaQgWU2sONj/',
  'https://www.instagram.com/reel/DW04mgIDP6v/',
  'https://www.instagram.com/reel/DWvrH7_jH_G/',
  'https://www.instagram.com/reel/DWeE1BQjHuZ/',
  'https://www.instagram.com/reel/DU8dkRSjHAY/',
  'https://www.instagram.com/reel/DUlTk-LDDmy/',
  'https://www.instagram.com/reel/DQmcaCCDHbW/',
  'https://www.instagram.com/reel/DN5th1WDCW8/',
  'https://www.instagram.com/reel/DSUxFDODBOM/',
  'https://www.instagram.com/reel/DWlZzYmjDJp/',
  'https://www.instagram.com/reel/DYUo0GOMKuR/',
];

/* ── tokens ─────────────────────────────────────── */
const GLD  = GOLD;                    // gold fills / buttons / icons
const GT   = 'var(--k-gold-text)';    // gold used as text
const GS   = 'rgba(255,193,7,0.09)';
const GL   = 'rgba(255,193,7,0.26)';
const MUT  = 'var(--k-mut)';
const LT   = 'var(--k-lt)';
const CARD = 'rgb(var(--k-w) / 0.04)';
const CBR  = 'rgb(var(--k-w) / 0.08)';
const INK  = '#18202F';
const INK2 = '#56617A';
// Page-scoped colours (defined in the <style> block below; dark values = the original literals)
const CY    = 'var(--soti-cy)';     // cyan accent (#67e8f9 in dark)
const TEAL  = 'var(--soti-teal)';   // Wajeez teal text (#8FDAE3 in dark)

const WA_PHONE_ONLINE  = '962771052222'; // ياقوت — مباشر تفاعلي
const WA_PHONE_ONSITE  = '962790234483'; // آية — حضوري

/* ── wave helpers ────────────────────────────────── */
function waveThumb(seed: number, n = 38, w = 120, h = 26): string {
  let s = ((seed * 1234567 + 89) >>> 0);
  const rand = () => { s = ((s * 1664525 + 1013904223) >>> 0); return s / 4294967296; };
  const step = w / n;
  const lines = Array.from({ length: n }, (_, i) => {
    const a = (0.28 + rand() * 0.72) * (h / 2 - 1);
    const x = (i * step + step / 2);
    return `<line x1="${x.toFixed(1)}" y1="${(h/2-a).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(h/2+a).toFixed(1)}"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${lines.join('')}</g></svg>`;
}


/* ── data ────────────────────────────────────────── */
interface Station {
  n: string; phase: number; standalone: boolean; wajeez?: boolean;
  title: string; sub: string; chips: string[]; project: string;
  hours: string; badge: string; note: string;
}

const STATIONS: Station[] = [
  { n:'01', phase:1, standalone:true,
    title:'أساسيات التعليق والأداء الصوتي',
    sub:'نبدأ بأن تسمع صوتك كما يسمعه الآخرون، لا كما يبلغك عبر عظام رأسك.',
    chips:['التنفّس الحجابي','مخارج الحروف','النبرات والتلوين','الإيقاع والوقفات','الاستماع النقدي','العناية بالصوت'],
    project:'تسجيل نصّ محايد نظيف، مع مقارنة موثّقة بين أدائك قبل التدريب وبعده.',
    hours:'6 ساعات', badge:'', note:'متاحة كدورة مستقلة أطول' },
  { n:'02', phase:1, standalone:true,
    title:'تمكين اللغة العربية وفنون التحرير اللغوي',
    sub:'المذيع تحميه الصورة من أثر الخطأ اللغوي؛ أمّا المعلّق فلا يملك إلا أذن المستمع.',
    chips:['سلامة اللغة','الإعراب التطبيقي','الوقف والابتداء','الأخطاء الشائعة','تشكيل النصّ','تحرير النصّ للأذن'],
    project:'قراءة نصّ مشكّل كامل دون خطأ، وتحرير نصّ ركيك ليصلح للقراءة الصوتية.',
    hours:'6 ساعات', badge:'', note:'متاحة كدورة مستقلة أطول' },
  { n:'03', phase:1, standalone:false,
    title:'التقنية والاستوديو',
    sub:'الغرفة تُسجَّل معك شئت أم أبيت؛ فأجود الأصوات في أسوأ الغرف يخرج رديئاً.',
    chips:['أنواع الميكروفونات','تجهيز مساحة التسجيل','ضبط الجين والمسافة','معالجة الضجيج','المعالجة الأساسية','مواصفات التصدير'],
    project:'مساحة تسجيل مجهّزة، وملفّ صوتي معالج بمواصفات البثّ.',
    hours:'4 ساعات', badge:'', note:'' },
  { n:'04', phase:2, standalone:false,
    title:'الإعلانات التجارية والراديو والبرومو',
    sub:'ثلاثون ثانية تحتمل مئة قرار: موضع الوقف، ومواضع الرفع، ومواضع الصمت.',
    chips:['قراءة الإعلان','الطاقة والإلحاح','البرومو الإذاعي','التاق لاين','الضبط على التوقيت','تنويعات الأداء'],
    project:'ثلاثة إعلانات بثلاث نبرات مختلفة، ثلاثون ثانية لكلٍّ منها.',
    hours:'4 ساعات', badge:'', note:'' },
  { n:'05', phase:2, standalone:false,
    title:'الوثائقي والتعليق السردي',
    sub:'غاية الأداء الوثائقي أن تختفي: صوتٌ يُنسي المستمع أنّ ثمّة من يقرأ.',
    chips:['نبرة الوثائقي','التعليق على الصورة','إدارة الأنفاس الطويلة','المزامنة مع المشهد','السرد التاريخي','الأدلّة الصوتية'],
    project:'تعليق كامل على مشهد وثائقي مدّته ثلاث دقائق.',
    hours:'4 ساعات', badge:'', note:'' },
  { n:'06', phase:2, standalone:false, wajeez:true,
    title:'الكتب الصوتية والروايات',
    sub:'تقرأ ساعتين متّصلتين وتبقى على الشخصية نفسها والنبرة نفسها؛ أطول اختبار للنفس والذاكرة الصوتية.',
    chips:['التحمّل الصوتي','تمييز الشخصيات','السرد بصوت الراوي','إدارة الحوار الروائي','الاتّساق عبر الفصول','التصحيح والمراجعة'],
    project:'فصل كامل من رواية، من خمس عشرة إلى عشرين دقيقة بجودة النشر.',
    hours:'4 ساعات', badge:'محطة وجيز', note:'هذا المشروع أوّل عمل مؤهَّل للنشر على تطبيق وجيز.' },
  { n:'07', phase:2, standalone:false,
    title:'الدوبلاج وأداء الشخصيات',
    sub:'تعمل تحت قيدين: صوت غيرك، وحركة شفتيه؛ وبينهما ينبغي أن يبدو أداؤك طبيعياً.',
    chips:['مزامنة الشفاه','بناء الشخصية الصوتية','الدوبلاج الدرامي','أصوات الأنيميشن','شخصيات الألعاب','تعدّد الطبقات الصوتية'],
    project:'دوبلاج مشهد درامي، وثلاث شخصيات متمايزة من صوتك.',
    hours:'3 ساعات', badge:'', note:'' },
  { n:'08', phase:2, standalone:false,
    title:'التعليق التعليمي والتدريبي',
    sub:'سيستمع إليك المتعلّم ساعتين متّصلتين؛ والمهارة كلّها في أن لا يفقد تركيزه.',
    chips:['نبرة الشرح','إيقاع التعلّم','التعليق على الشرائح','محتوى التدريب المؤسسي','المناهج الصوتية','التبسيط الصوتي'],
    project:'وحدة تعليمية صوتية كاملة، جاهزة لمنصّة تعليم إلكتروني.',
    hours:'2 ساعة', badge:'', note:'' },
  { n:'09', phase:2, standalone:false,
    title:'التسجيلات المؤسسية و IVR',
    sub:'جملة واحدة يسمعها ألف عميل شهرياً؛ أدقّ عمل بأقلّ الكلمات.',
    chips:['رسائل الردّ الآلي (IVR)','قوائم الخيارات','رسائل الانتظار','التسجيلات ثنائية اللغة','الفيديو التعريفي','نبرة الهوية المؤسسية'],
    project:'حزمة IVR كاملة لشركة: ترحيب، وقوائم، وانتظار، ورسائل خارج أوقات العمل.',
    hours:'2 ساعة', badge:'', note:'' },
  { n:'10', phase:2, standalone:false,
    title:'البودكاست والمحتوى الرقمي',
    sub:'هنا لا تؤدّي دوراً، بل تتحدّث بصوتك أنت؛ وهذا أصعب من التمثيل.',
    chips:['نبرة البودكاست','الإنترو والأوترو','الإعلان المدمج','صوت المحتوى القصير','الاتّساق بين الحلقات','الحضور الصوتي الرقمي'],
    project:'حلقة بودكاست كاملة بصوتك، مع إنترو وأوترو وإعلان مدمج.',
    hours:'2 ساعة', badge:'', note:'التركيز على الأداء الصوتي. الإعداد والإنتاج موضعهما ماستركلاس الإعلام.' },
  { n:'11', phase:3, standalone:false,
    title:'الـ Demo Reel والهوية الصوتية',
    sub:'تسعون ثانية تُحدّد ما إذا كان العميل سيردّ عليك؛ وهي عملية انتقاء لا تجميع.',
    chips:['انتقاء المقاطع','بناء الـ Reel','الهوية الصوتية','الملفّ التعريفي','صفحة الأعمال','التسويق الذاتي'],
    project:'ملفّ تعريفي احترافي جاهز للإرسال إلى العملاء.',
    hours:'2 ساعة', badge:'', note:'' },
  { n:'12', phase:3, standalone:false,
    title:'احتراف السوق: التسعير والعقود',
    sub:'الصوت الجيّد وحده لا يكفي؛ ما ينقصك أن تعرف كيف تُسعّر، وأين لا تتنازل.',
    chips:['تسعير الساعة الصوتية','التسعير حسب الاستخدام','حقوق الاستخدام والبثّ','صياغة العقد','إدارة التعديلات','العملاء والفواتير'],
    project:'قائمة أسعارك، ونموذج عقدك، وعرض سعر لعميل حقيقي.',
    hours:'2 ساعة', badge:'', note:'' },
];

/** English copy for each station, keyed by station number. */
const STATIONS_EN: Record<string, Pick<Station, 'title' | 'sub' | 'chips' | 'project' | 'hours' | 'badge' | 'note'>> = {
  '01': { title:'Voice-over & voice performance fundamentals',
    sub:'We start by teaching you to hear your voice the way others hear it, not the way it reaches you through your own skull.',
    chips:['Diaphragmatic breathing','Articulation','Tone and colour','Rhythm and pauses','Critical listening','Vocal care'],
    project:'A clean neutral read, with a documented before-and-after comparison of your performance.',
    hours:'6 hours', badge:'', note:'Also available as a longer standalone course' },
  '02': { title:'Arabic language for media & script editing',
    sub:'A TV presenter can hide a slip behind the picture; a voice artist has nothing but the listener’s ear.',
    chips:['Correct Arabic','Applied grammar','Where to pause and resume','Common mistakes','Adding diacritics','Editing for the ear'],
    project:'Read a fully voweled text without a single error, and rework a clumsy script so it reads well aloud.',
    hours:'6 hours', badge:'', note:'Also available as a longer standalone course' },
  '03': { title:'Tech & studio',
    sub:'The room gets recorded along with you, like it or not; the best voice in the worst room still sounds bad.',
    chips:['Microphone types','Setting up a recording space','Gain and distance','Noise treatment','Basic processing','Export specs'],
    project:'A treated recording space and an audio file processed to broadcast spec.',
    hours:'4 hours', badge:'', note:'' },
  '04': { title:'Commercials, radio & promos',
    sub:'Thirty seconds hold a hundred decisions: where to pause, where to lift, where to go silent.',
    chips:['Reading an ad','Energy and urgency','Radio promos','Taglines','Hitting the time','Performance variations'],
    project:'Three ads in three different tones, thirty seconds each.',
    hours:'4 hours', badge:'', note:'' },
  '05': { title:'Documentary & narration',
    sub:'The goal of documentary narration is to disappear: a voice that makes the listener forget anyone is reading.',
    chips:['Documentary tone','Narrating to picture','Managing long breaths','Syncing to the scene','Historical narration','Audio guides'],
    project:'Full narration for a three-minute documentary scene.',
    hours:'4 hours', badge:'', note:'' },
  '06': { title:'Audiobooks & fiction',
    sub:'Two straight hours of reading while holding the same character and the same tone: the longest test of breath and vocal memory.',
    chips:['Vocal stamina','Distinguishing characters','The narrator’s voice','Handling dialogue','Consistency across chapters','Pickups and review'],
    project:'A full novel chapter, 15 to 20 minutes, at publishing quality.',
    hours:'4 hours', badge:'Wajeez station', note:'This project is your first piece eligible for publishing on the Wajeez app.' },
  '07': { title:'Dubbing & character performance',
    sub:'You work under two constraints, someone else’s voice and their lip movements, and still have to sound natural.',
    chips:['Lip sync','Building a vocal character','Drama dubbing','Animation voices','Game characters','Vocal range and layers'],
    project:'Dub a drama scene, plus three distinct characters from your own voice.',
    hours:'3 hours', badge:'', note:'' },
  '08': { title:'E-learning & training narration',
    sub:'A learner will listen to you for two hours straight; the whole skill is keeping them focused.',
    chips:['Explainer tone','Learning pace','Narrating slides','Corporate training content','Audio curricula','Making it simple'],
    project:'A complete audio learning unit, ready for an e-learning platform.',
    hours:'2 hours', badge:'', note:'' },
  '09': { title:'Corporate recordings & IVR',
    sub:'One sentence heard by a thousand customers a month: the most precise work with the fewest words.',
    chips:['IVR messages','Option menus','On-hold messages','Bilingual recordings','Corporate videos','Brand voice'],
    project:'A complete IVR package for a company: welcome, menus, on-hold and out-of-hours messages.',
    hours:'2 hours', badge:'', note:'' },
  '10': { title:'Podcasting & digital content',
    sub:'Here you are not playing a role but speaking as yourself, and that is harder than acting.',
    chips:['Podcast tone','Intros and outros','Host-read ads','Short-form content voice','Consistency across episodes','Digital vocal presence'],
    project:'A full podcast episode in your own voice, with intro, outro and a host-read ad.',
    hours:'2 hours', badge:'', note:'The focus is voice performance. Show prep and production are covered in the Media Masterclass.' },
  '11': { title:'Demo reel & vocal identity',
    sub:'Ninety seconds decide whether a client gets back to you, and building them is about selection, not collection.',
    chips:['Choosing clips','Building the reel','Vocal identity','Voice profile','Portfolio page','Self-marketing'],
    project:'A professional voice profile, ready to send to clients.',
    hours:'2 hours', badge:'', note:'' },
  '12': { title:'Going pro: pricing & contracts',
    sub:'A good voice is not enough on its own; you also need to know how to price, and where not to give ground.',
    chips:['Pricing a finished hour','Usage-based pricing','Usage and broadcast rights','Drafting a contract','Handling revisions','Clients and invoicing'],
    project:'Your rate card, your contract template and a quote for a real client.',
    hours:'2 hours', badge:'', note:'' },
};

/* The full path is 44 h in both modes; a basics graduate skips the hours they already took.
   onsite: basics 16 h (stations 1–3, incl. "التقنية") + 25 h + 3 h project = 44 h
   online: basics 12 h (stations 1–2) + 29 h (incl. home-studio "التقنية") + 3 h project = 44 h */
const PATH_HOURS = 44;
const BASICS_HOURS = { onsite: 16, live: 12 } as const;
// Band colours are CSS vars so they can darken in the light theme (dark values unchanged).
const B1 = 'var(--soti-b1)', B2 = 'var(--soti-cy)', B3 = 'var(--soti-vi)';
const PHASE_BANDS: Record<'onsite' | 'live', { from: number; to: number; label: Bi; sub: Bi; note: Bi; color: string }[]> = {
  onsite: [
    { from:0,  to:3,  label:{ ar:'المرحلة الأولى',  en:'Phase 1' }, sub:{ ar:'التأسيس · 16 ساعة', en:'Foundations · 16 hours' },          note:{ ar:'= دورة الأساسيات الحضورية', en:'= the in-person basics course' }, color: B1 },
    { from:3,  to:10, label:{ ar:'المرحلة الثانية', en:'Phase 2' }, sub:{ ar:'التخصّصات · 21 ساعة', en:'Specialisms · 21 hours' },        note:{ ar:'', en:'' }, color: B2 },
    { from:10, to:12, label:{ ar:'المرحلة الثالثة', en:'Phase 3' }, sub:{ ar:'الاحتراف والسوق · 4 ساعات', en:'Going pro · 4 hours' },     note:{ ar:'', en:'' }, color: B3 },
  ],
  live: [
    { from:0,  to:2,  label:{ ar:'المرحلة الأولى',  en:'Phase 1' }, sub:{ ar:'التأسيس · 12 ساعة', en:'Foundations · 12 hours' },             note:{ ar:'= دورة الأساسيات أونلاين', en:'= the live online basics course' }, color: B1 },
    { from:2,  to:10, label:{ ar:'المرحلة الثانية', en:'Phase 2' }, sub:{ ar:'التقنية والتخصّصات · 25 ساعة', en:'Tech & specialisms · 25 hours' }, note:{ ar:'', en:'' }, color: B2 },
    { from:10, to:12, label:{ ar:'المرحلة الثالثة', en:'Phase 3' }, sub:{ ar:'الاحتراف والسوق · 4 ساعات', en:'Going pro · 4 hours' },         note:{ ar:'', en:'' }, color: B3 },
  ],
};
/** Station hours/titles that differ by mode (onsite basics stations run longer). */
const ONSITE_HOURS: Record<string, string> = {};
const LIVE_HOURS: Record<string, string> = {};
const LIVE_TITLES: Record<string, Bi> = { '03': { ar: 'التقنية والاستوديو المنزلي', en: 'Tech & the home studio' } };

const ALBUM = [
  { n:'01', title:'نصّ محايد · قبل وبعد',          kind:'تأسيس',    en:'Neutral read · before & after',   kindEn:'Foundations', hot:false },
  { n:'02', title:'قراءة نصّ مشكّل كامل',           kind:'لغة',       en:'A fully voweled read',            kindEn:'Language',    hot:false },
  { n:'03', title:'ملفّ بمواصفات البثّ',            kind:'تقنية',    en:'A broadcast-spec file',           kindEn:'Tech',        hot:false },
  { n:'04', title:'ثلاثة إعلانات · ثلاث نبرات',    kind:'إعلان',    en:'Three ads · three tones',         kindEn:'Commercial',  hot:false },
  { n:'05', title:'تعليق وثائقي · ثلاث دقائق',     kind:'وثائقي',   en:'Documentary narration · 3 min',   kindEn:'Documentary', hot:false },
  { n:'06', title:'فصل رواية · 15–20 دقيقة',        kind:'كتاب صوتي', en:'Novel chapter · 15–20 min',       kindEn:'Audiobook',   hot:true  },
  { n:'07', title:'دوبلاج مشهد + ثلاث شخصيات',      kind:'دوبلاج',   en:'Dubbed scene + three characters', kindEn:'Dubbing',     hot:false },
  { n:'08', title:'وحدة تعليمية صوتية',             kind:'تعليمي',   en:'An audio learning unit',          kindEn:'E-learning',  hot:false },
  { n:'09', title:'حزمة IVR كاملة لشركة',           kind:'مؤسسي',    en:'A full company IVR package',      kindEn:'Corporate',   hot:false },
  { n:'10', title:'حلقة بودكاست بصوتك',             kind:'بودكاست',  en:'A podcast episode in your voice', kindEn:'Podcast',     hot:false },
  { n:'11', title:'ملفّ تعريفي احترافي',            kind:'هوية',     en:'A professional voice profile',    kindEn:'Identity',    hot:true  },
  { n:'12', title:'قائمة أسعار ونموذج عقد',         kind:'سوق',      en:'Rate card & contract template',   kindEn:'Market',      hot:false },
];


const TRAINERS = [
  { name:'يسار عبده', role:'مدرّبة إعلامية، وخبيرة تعليق صوتي، ومختصّة في تطوير الأداء الصوتي',
    bio:'مدرّبة معتمدة لدى الأمم المتحدة والمؤسسات الوطنية، بخبرة تزيد على عشرين عاماً في الإعلام والتعليق الصوتي والتدريب المهني. تحمل بكالوريوس اللغة الإنجليزية وعلم الأصوات (Phonetics)، وماجستير حقوق الإنسان. تشمل خبرتها الدبلجة والأفلام الوثائقية والكتب الصوتية والتعليق الإعلاني.',
    chips:['علم الأصوات','الدبلجة','الكتب الصوتية','التعليق الإعلاني','تطوير الأداء'],
    img: trainerYasar, imgPosition: '50% 32%' },
  { name:'عمر الدرابكة', role:'معلّق صوتي محترف، ومدرّب أداء وإلقاء خطابي',
    bio:'سجّل بصوته مئات الأفلام الوثائقية والإعلانات التجارية لكبرى الشركات والمؤسسات الإعلامية في الخليج والشرق الأوسط. حاصل على دبلوم الإعلام من الأكاديمية العالمية للفنون والإبداع في فلوريدا، بخبرة تزيد على اثنتَي عشرة سنة في التدريب الصوتي.',
    chips:['الوثائقي','الإعلانات','الإلقاء الخطابي','التدريب الصوتي','التمكين اللغوي'],
    img: trainerOmar, imgPosition: '50% 16%' },
  { name:'رنا العزام', role:'إعلامية ومدربة أداء ومختصة بالتحرير اللغوي',
    bio:'الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلامي حول المرأة العربية.',
    chips:['قنوات فضائية وإذاعات','جوائز إعلامية','بكالوريوس لغة عربية — اليرموك'],
    img: trainerRana, imgPosition: '50% 30%' },
];
const TRAINERS_EN: typeof TRAINERS = [
  { name:'Yasar Abdo', role:'Media trainer, voice-over expert and voice performance coach',
    bio:'A trainer accredited by the United Nations and national institutions, with more than twenty years in media, voice-over and professional training. She holds a BA in English and Phonetics and a master’s in Human Rights. Her work spans dubbing, documentaries, audiobooks and commercial voice-over.',
    chips:['Phonetics','Dubbing','Audiobooks','Commercial voice-over','Performance coaching'],
    img: trainerYasar, imgPosition: '50% 32%' },
  { name:'Omar Al-Darabkeh', role:'Professional voice artist and coach in performance and public speaking',
    bio:'He has voiced hundreds of documentaries and commercials for leading companies and media organisations across the Gulf and the Middle East. He holds a diploma in media from the International Academy of Arts and Creativity in Florida, and has more than twelve years of experience in voice training.',
    chips:['Documentary','Commercials','Public speaking','Voice training','Arabic language'],
    img: trainerOmar, imgPosition: '50% 16%' },
  { name:'Rana Al-Azzam', role:'Broadcaster, performance coach and Arabic script editor',
    bio:'Rana Mohammad Al-Azzam is an accredited producer and presenter of TV, radio and podcast programmes. She has worked with major media outlets including Roya TV, Saad TV and Hayat FM, and spent years as an editor and proofreader at the Arabic Language Academy and a presenter on its radio station. She has delivered specialist training for media students at the University of Petra and for major government bodies, and won an award for the best media production on Arab women.',
    chips:['TV and radio','Media awards','BA in Arabic — Yarmouk University'],
    img: trainerRana, imgPosition: '50% 30%' },
];

const OUTCOMES = [
  { n:'01', title:'أداء صوتي مضبوط',     desc:'تنفّس محكم، ومخارج حروف سليمة، وقدرة على تلوين النبرة عند الطلب لا بالمصادفة.' },
  { n:'02', title:'لغة عربية سليمة',     desc:'قراءة نصّ مشكّل دون خطأ، وتحرير النصّ ليُقرأ بالأذن لا بالعين.' },
  { n:'03', title:'أدوات العمل الحرّ',   desc:'قائمة أسعار، ونموذج عقد، وملفّ تعريفي مُهندَس جاهز للإرسال إلى العميل.' },
  { n:'04', title:'جاهزية مهنية حقيقية', desc:'شهادة معتمدة من وجيز، ومسار تأهيل للنشر على المنصّة — وصوت مُقيَّم ومعتمد للانطلاق في السوق.' },
];
const OUTCOMES_EN: typeof OUTCOMES = [
  { n:'01', title:'Controlled voice performance', desc:'Steady breath, clean articulation, and the ability to colour your tone on demand, not by accident.' },
  { n:'02', title:'Correct Arabic',               desc:'Read a fully voweled text without errors, and edit scripts to be read by the ear, not the eye.' },
  { n:'03', title:'Freelance toolkit',            desc:'A rate card, a contract template and an engineered voice profile ready to send to clients.' },
  { n:'04', title:'Real professional readiness',  desc:'A certificate accredited by Wajeez and a route to publishing on the platform, with a voice that has been assessed and approved for the market.' },
];

const FAQS = [
  { q:'صوتي عادي — هل أستطيع أن أصبح معلّقاً صوتياً؟',
    a:'التعليق الصوتي مهارة تُتعلَّم لا موهبة تُولَد. المطلوب صوت سليم، وأذن تُدرك الفرق، واستعداد للتدريب. والسوق لا يطلب نوعاً واحداً من الأصوات؛ فالصوت العادي يجد عملاً في الوثائقي والتعليمي أكثر ممّا يجده الصوت الرنّان. تحدّث مع ياقوت وسيُقيَّم صوتك مجاناً قبل أيّ التزام.' },
  { q:'هل أستطيع الالتحاق بالماستركلاس إذا لم أدرس التعليق الصوتي من قبل؟',
    a:'نعم، الماستركلاس مصمَّم ليبدأ من الصفر. المحطتان الأولى والثانية (الأساسيات واللغة العربية) تضعانك على أرضية صلبة قبل الدخول في التخصّصات. الشرط الوحيد: صوت سليم واستعداد للتدريب.' },
  { q:'هل يمكنني اختيار بعض المحطات فقط؟',
    a:'لا، والقرار مقصود. المعلّق الذي يعيش من صوته في السوق العربي لا يعتمد على تخصّص واحد: الإعلانات موسمية، والكتب الصوتية طويلة الأمد، والتسجيلات المؤسسية ثابتة. ومعرفتك بها جميعاً تحمي دخلك من خمود قطاع بعينه.' },
  { q:'ما الفرق بين الحضوري والمباشر التفاعلي (Online LIVE)؟',
    a:'المنهج والمدرّبون ومستوى التدريب واحد في الحالتين. الفرق في بيئة التعلّم: في الحضوري تسجّل داخل استوديو كاسيت بميكروفون كوندنسر وغرفة معالَجة صوتياً مع تصحيح فوري. وفي المباشر التفاعلي تتدرّب من موقعك عبر جلسات مباشرة حيّة مع المدرّب، وتُحفظ لك تسجيلات الجلسات للمراجعة.' },
  { q:'هل أحتاج استوديو ومعدّات خاصة؟',
    a:'لا في الحضوري، إذ تُسجّل في استوديو كاسيت. وفي المباشر التفاعلي (Online LIVE)، المحطة الثالثة مخصّصة لتعليمك تجهيز مساحة تسجيل مقبولة بأقلّ تكلفة. أمّا مشروع التخرّج فيُهندَس بيد مهندس الصوت في الحالتين.' },
  { q:'هل التسجيلات متاحة في Online LIVE؟',
    a:'نعم، تسجيلات الجلسات متاحة للمراجعة في مسار المباشر التفاعلي (Online LIVE). تعود إليها متى شئت طوال فترة الماستركلاس.' },
  { q:'هل التقسيط متاح؟',
    a:'نعم، التقسيط متاح. تُثبَّت مقعدك بالدفعة الأولى، وتُوزَّع باقي الدفعات على مراحل الماستركلاس. للتفاصيل تحدّث مع ياقوت مباشرة.' },
  { q:'هل أستطيع دراسة بعض الدورات أولًا ثم الالتحاق بالماستركلاس؟',
    a:'نعم. المحطتان الأولى والثانية متاحتان كدورات مستقلة أطول. إن أتممتَهما مسبقاً يُحتسب لك ذلك عند الالتحاق بالماستركلاس. تحدّث مع ياقوت لمعرفة كيفية احتساب ما أتممتَه.' },
  { q:'ما الذي أحصل عليه عند إكمال الماستركلاس؟',
    a:'تتخرّج بمحفظة من 13 مخرجاً صوتياً يغطّون كلّ قطاعات السوق، وملفّ تعريفي احترافي، وقائمة أسعار، ونموذج عقد — بالإضافة إلى شهادة معتمدة من تطبيق وجيز، ومسار التأهيل للنشر على المنصّة.' },
  { q:'كيف يعمل الاعتماد من وجيز؟',
    a:'وجيز — أكبر مكتبة صوتية وبودكاست في الشرق الأوسط — هي جهة الاعتماد الرسمية. بعد إتمام الماستركلاس تُسلّم مشروعك لمراجعة فنية؛ باجتيازك التقييم تصبح مؤهَّلاً للترشيح لأعمال تسجيل على المنصّة كمعلّق صوتي. الشهادة والاعتماد مضمونان لكلّ من يُكمل الماستركلاس.' },
  { q:'هل الماستركلاس يضمن لي عملًا بعد التخرج؟',
    a:'لا يضمن الماستركلاس عقد عمل. ما يضمنه هو تخرّجك بمحفظة أعمال حقيقية، وأدوات الدخول للسوق من تسعير وعقود وملفّ تعريفي. الترشيح لأعمال وجيز مرتبط باجتياز التقييم الفني وبتوفّر مشاريع تناسب نبرة صوتك.' },
  { q:'ما الفرق بين هذا الماستركلاس وماستركلاس الإعلام؟',
    a:'ماستركلاس الإعلام يبنيك إعلامياً: تقديماً وصحافةً وعملاً ميدانياً وإنتاجاً — والصوت فيه أداة من أدوات عدّة. وهذا الماستركلاس يبنيك معلّقاً صوتياً: الصوت هو المنتَج نفسه من التنفّس إلى الدوبلاج إلى التسعير.' },
];
const FAQS_EN: typeof FAQS = [
  { q:'My voice is ordinary. Can I still become a voice artist?',
    a:'Voice-over is a skill you learn, not a gift you are born with. You need a healthy voice, an ear that can hear the difference, and a willingness to train. The market does not want just one kind of voice; an ordinary voice often finds more work in documentary and e-learning than a booming one does. Talk to Yaqout and your voice will be assessed for free before you commit to anything.' },
  { q:'Can I join the Masterclass if I have never studied voice-over?',
    a:'Yes. The Masterclass is designed to start from zero. Stations one and two (fundamentals and Arabic language) give you solid ground before you move on to the specialisms. The only requirement: a healthy voice and a willingness to train.' },
  { q:'Can I pick only some of the stations?',
    a:'No, and that is deliberate. A voice artist who earns a living in the Arab market cannot rely on a single specialism: commercials are seasonal, audiobooks are long-term, and corporate work is steady. Knowing all of them protects your income when one sector goes quiet.' },
  { q:'What is the difference between in-person and live online?',
    a:'The curriculum, the trainers and the level of training are the same in both. The difference is the learning environment: in person, you record inside the Kaseet studio with a condenser microphone and an acoustically treated room, with instant correction. Live online, you train from wherever you are in live sessions with the trainer, and the session recordings are kept for you to review.' },
  { q:'Do I need my own studio and equipment?',
    a:'Not for in-person, since you record in the Kaseet studio. For live online, station three is dedicated to showing you how to set up a decent recording space on a small budget. Either way, your graduation project is engineered by a sound engineer.' },
  { q:'Are recordings available in live online?',
    a:'Yes. Session recordings are available for review on the live online track, and you can go back to them whenever you like for the length of the Masterclass.' },
  { q:'Can I pay in instalments?',
    a:'Yes. You secure your seat with the first payment, and the remaining payments are spread across the stages of the Masterclass. For details, talk to Yaqout directly.' },
  { q:'Can I take some courses first and join the Masterclass later?',
    a:'Yes. Stations one and two are available as longer standalone courses. If you have already completed them, they count towards the Masterclass when you join. Talk to Yaqout to see how your completed hours will be credited.' },
  { q:'What do I get when I finish the Masterclass?',
    a:'You graduate with a portfolio of 13 voice pieces covering every sector of the market, a professional voice profile, a rate card and a contract template, plus a certificate accredited by the Wajeez app and a route to publishing on the platform.' },
  { q:'How does the Wajeez accreditation work?',
    a:'Wajeez, the largest audiobook and podcast library in the Middle East, is the official accrediting body. After the Masterclass you submit your project for technical review; if you pass, you become eligible to be put forward for recording work on the platform as a voice artist. The certificate and accreditation are guaranteed for everyone who completes the Masterclass.' },
  { q:'Does the Masterclass guarantee me work after graduation?',
    a:'The Masterclass does not guarantee a job contract. What it does guarantee is that you graduate with a real portfolio and the tools to enter the market: pricing, contracts and a voice profile. Being put forward for Wajeez work depends on passing the technical review and on there being projects that suit your voice.' },
  { q:'How is this different from the Media Masterclass?',
    a:'The Media Masterclass builds you as a media professional: presenting, journalism, field work and production, with your voice as one tool among many. This Masterclass builds you as a voice artist: the voice is the product itself, from breathing to dubbing to pricing.' },
];

/* ── sub-components ──────────────────────────────── */
function StationItem({ s, open, onToggle }: { s: Station; open: boolean; onToggle: () => void }) {
  const { tr } = useLang();
  const isWj = !!s.wajeez;
  return (
    <div
      role="button" tabIndex={0}
      aria-expanded={open}
      onClick={onToggle}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
      style={{
        background: isWj
          ? `linear-gradient(180deg, rgba(30,122,133,.14), ${open ? GS : CARD} 55%)`
          : (open ? `linear-gradient(160deg, ${GS}, rgb(var(--k-w) / 0.025) 60%)` : CARD),
        border: `1px solid ${isWj ? (open ? 'rgba(30,122,133,.55)' : 'rgba(30,122,133,.36)') : (open ? GL : CBR)}`,
        borderRadius: 14, padding: '18px 22px', cursor: 'pointer',
        transition: 'border-color .2s, background .2s', marginBottom: 0,
      }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <div style={{
          flexShrink: 0, width: 42, height: 42, borderRadius: 12,
          background: 'var(--soti-well)',
          border: `1px solid ${isWj ? 'rgba(30,122,133,.55)' : (open ? GL : CBR)}`,
          display: 'grid', placeContent: 'center',
          fontFamily: FP, fontSize: 14, fontWeight: 700,
          color: isWj ? TEAL : GT,
        }}>{s.n}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontFamily: F, fontSize: 16.5, fontWeight: 800, color: OFF, lineHeight: 1.5 }}>{s.title}</span>
            {s.standalone && (
              <span style={{ fontFamily: F, fontSize: 11, fontWeight: 700, background: GLD, color: '#1A1206', padding: '2px 9px', borderRadius: 999 }}>
                {tr('متاحة منفردةً', 'Also standalone')}
              </span>
            )}
            {isWj && (
              <span style={{ fontFamily: F, fontSize: 11, fontWeight: 700, background: 'rgba(30,122,133,.18)', border: '1px solid rgba(30,122,133,.45)', color: TEAL, padding: '2px 9px', borderRadius: 999 }}>
                {s.badge}
              </span>
            )}
          </div>
          <div style={{ fontFamily: F, fontSize: 13, color: MUT, lineHeight: 1.7 }}>{s.sub}</div>
        </div>

        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, color: isWj ? TEAL : GT }}>
          <ChevronDown size={16} color="currentColor"
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
        </div>
      </div>

      {open && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${CBR}` }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 12 }}>
            {s.chips.map(chip => (
              <span key={chip} style={{
                fontFamily: F, fontSize: 12, color: LT,
                background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`,
                padding: '4px 11px', borderRadius: 999,
              }}>{chip}</span>
            ))}
          </div>
          <div style={{ fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.75, marginBottom: 10 }}>
            <span style={{ color: isWj ? TEAL : GT, fontWeight: 700 }}>{tr('المشروع التطبيقي: ', 'Hands-on project: ')}</span>{s.project}
          </div>
          {s.note && (
            <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginBottom: 8 }}>{s.note}</div>
          )}
          <div style={{ fontFamily: F, fontSize: 12, color: MUT }}>⏱ {s.hours}</div>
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
        <span aria-hidden="true" style={{ color: GT, fontSize: 22, lineHeight: 1, transform: open ? 'rotate(45deg)' : 'none', transition: 'transform .25s', flexShrink: 0 }}>+</span>
      </button>
      {open && (
        <div style={{ padding: '0 22px 18px', fontFamily: F, fontSize: 14, color: MUT, lineHeight: 1.85 }}>{a}</div>
      )}
    </div>
  );
}

/* ── page ─────────────────────────────────────────── */
const scrollToCheckout = () => {
  document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export default function MasarSotiPage() {
  const [openIdx, setOpenIdx]           = useState<number | null>(null);
  const [checkoutMode, setCheckoutMode] = useState<'onsite' | 'live'>('onsite');
  // Price, hours and cohorts come from the admin panel (fallbacks only while loading / unset).
  const live = useMasterclassLive('masar-soti');
  const listUSD = live.livePriceUSD ?? 750;
  const vm = voiceMasterclassAmounts(listUSD);
  // What's left after the basics: onsite 25 + 3 = 28 h, online 29 + 3 = 32 h.
  const mcHours = (m: 'onsite' | 'live') => PATH_HOURS - BASICS_HOURS[m];
  const heroHours = PATH_HOURS;
  const modeCohort = live.next[checkoutMode];
  // Booking opens the one-screen checkout with cohort, mode and plan already chosen.
  const goCheckout = (m: 'onsite' | 'live', cohortId: number, plan: 'deposit' | 'full' = 'deposit') => {
    window.location.assign(masterclassCheckoutUrl('masar-soti', m, cohortId, plan));
  };
  const bookCohort = (m: 'onsite' | 'live') => (c: MasterclassCohort) => goCheckout(m, c.id);
  const [expandAll, setExpandAll]       = useState(false);
  const [openPhases, setOpenPhases]     = useState<number[]>([]);
  const [showAllAlbum, setShowAllAlbum] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(true);

  useEffect(() => {
    const checkout = document.getElementById('checkout');
    const reels = document.getElementById('voices');
    let checkoutReached = false;
    let reelsVisible = false;
    const update = () => setStickyVisible(!checkoutReached && !reelsVisible);
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === checkout) {
          checkoutReached = entry.isIntersecting || entry.boundingClientRect.top <= 0;
        }
        if (entry.target === reels) reelsVisible = entry.isIntersecting;
      });
      update();
    }, { threshold: 0.1 });
    if (checkout) obs.observe(checkout);
    if (reels) obs.observe(reels);
    return () => obs.disconnect();
  }, []);

  const { tr, isEn, lang, dir } = useLang();
  const Fwd = isEn ? ArrowRight : ArrowLeft;   // "forward" arrow follows reading direction

  usePageMeta({
    title: tr('ماستركلاس التعليق والأداء الصوتي', 'Voice-over & Voice Performance Masterclass'),
    description: tr(
      'ماستركلاس 44 ساعة مع مشروع تخرّج في التعليق والأداء الصوتي الاحترافي. 12 محطة تدريبية و13 مخرجاً صوتياً. حضوري ومباشر تفاعلي. شهادة معتمدة من وجيز.',
      'A 44-hour Masterclass in professional voice-over and voice performance, with a graduation project. 12 training stations and 13 voice pieces. In-person or live online. Certificate accredited by Wajeez.',
    ),
  });

  const WA_CONSULT = waLink(WA_PHONE_ONLINE, tr(
    'مرحباً، أودّ حجز استشارة تعليمية مجانية عن ماستركلاس التعليق والأداء الصوتي',
    'Hello, I’d like to book a free consultation about the Voice-over & Voice Performance Masterclass',
  ));
  const ALBUM_L = ALBUM.map(a => (isEn ? { ...a, title: a.en, kind: a.kindEn } : a));
  const TRAINERS_L = isEn ? TRAINERS_EN : TRAINERS;
  const OUTCOMES_L = isEn ? OUTCOMES_EN : OUTCOMES;
  const FAQS_L = isEn ? FAQS_EN : FAQS;

  function toggle(i: number) { setOpenIdx(openIdx === i ? null : i); setExpandAll(false); }
  function isOpen(i: number) { return expandAll || openIdx === i; }
  function handleExpandAll() { setOpenPhases(expandAll ? [] : [0, 1, 2]); setExpandAll(v => !v); setOpenIdx(null); }
  const togglePhase = (p: number) => setOpenPhases(ps => (ps.includes(p) ? ps.filter(x => x !== p) : [...ps, p]));
  const bands = PHASE_BANDS[checkoutMode];
  const stationFor = (st: Station): Station => {
    const base = isEn ? { ...st, ...STATIONS_EN[st.n] } : st;
    const liveTitle = LIVE_TITLES[st.n];
    return checkoutMode === 'live'
      ? { ...base, hours: LIVE_HOURS[st.n] ?? base.hours, title: liveTitle ? pick(liveTitle, lang) : base.title }
      : { ...base, hours: ONSITE_HOURS[st.n] ?? base.hours };
  };

  const WRP: React.CSSProperties = { ...INNER };
  const SH: React.CSSProperties = { textAlign: 'center', marginBottom: 52 };

  return (
    <div dir={dir} className="page-masar-canvas soti-page masar-masterclass-page" style={{ fontFamily: F, color: OFF, minHeight: '100vh', overflowX: 'hidden' }}>
      <style>{`
        /* page-scoped colours: dark = original literals, light = darker for contrast */
        .soti-page { --soti-cy:#67e8f9; --soti-teal:#8FDAE3; --soti-vi:#a78bfa; --soti-b1:#FFC107;
          --soti-well:rgba(0,0,0,.22); --soti-well-2:rgba(0,0,0,.24); --soti-well-3:rgba(0,0,0,.3);
          --soti-panel:#131B27; --soti-glass:rgba(2,6,23,.75); --soti-sticky:rgba(10,14,24,0.96); }
        html[data-theme='light'] .soti-page { --soti-cy:#0E7490; --soti-teal:#1E7A85; --soti-vi:#6D28D9; --soti-b1:#8A6200;
          --soti-well:rgba(27,43,75,.05); --soti-well-2:rgba(27,43,75,.04); --soti-well-3:rgba(255,255,255,.7);
          --soti-panel:#FFFFFF; --soti-glass:rgba(255,255,255,.85); --soti-sticky:rgba(251,248,241,.96); }
        @keyframes vu { 0%,100%{height:22%} 50%{height:100%} }
        @keyframes soti-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.8)} }
        @keyframes kaseetSpin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .soti-vu-bar { width:3px;border-radius:2px;background:rgba(255,193,7,.85);animation:vu 1.5s ease-in-out infinite; }
        .soti-live-dot { animation:soti-pulse 2s ease-in-out infinite; }
        .ka-spin-ring { animation:kaseetSpin 18s linear infinite; transform-origin:200px 200px; }
        .ka-spin-slow { animation:kaseetSpin 32s linear infinite reverse; transform-origin:200px 200px; }
        @media (prefers-reduced-motion:reduce){ .ka-spin-ring,.ka-spin-slow{animation:none!important} }
        @media (max-width:768px) {
          .soti-page { padding-bottom: calc(90px + env(safe-area-inset-bottom)); }
          .soti-hero-grid { grid-template-columns:1fr !important; }
          .soti-hero-shot { max-width:300px !important; order:-1; margin:0 auto 20px; }
          .soti-modes-grid { grid-template-columns:1fr !important; }
          .soti-acc-grid { grid-template-columns:1fr !important; }
          .soti-enroll-grid { grid-template-columns:1fr !important; }
        }
        :focus-visible { outline:2px solid #FFC107 !important;outline-offset:3px !important;border-radius:4px !important; }
      `}</style>

      {/* ═══════════════════════════════════════
          01. HERO — breadcrumb داخل الهيرو + حلقة دوّارة + بطاقات ميزات
      ═══════════════════════════════════════ */}
      <section className="sec sec--hero" style={{ padding: '0 0 88px' }}>
        <div style={WRP}>

          {/* breadcrumb — inside hero */}
          <nav aria-label={tr('مسار التنقل', 'Breadcrumb')} style={{ display:'flex', alignItems:'center', gap:6, paddingTop:96, paddingBottom:0, marginBottom:28 }}>
            <a href="/" style={{ display:'inline-flex', alignItems:'center', gap:4, fontFamily:F, fontSize:12.5, color:MUT, textDecoration:'none' }}>
              <Home size={12} strokeWidth={2} /> {tr('الرئيسية', 'Home')}
            </a>
            <span style={{ color:'rgb(var(--k-w) / .20)', fontSize:11 }}>/</span>
            <a href="/#masterclasses" style={{ fontFamily:F, fontSize:12.5, color:MUT, textDecoration:'none' }}>{tr('الماستركلاسات', 'Masterclasses')}</a>
            <span style={{ color:'rgb(var(--k-w) / .20)', fontSize:11 }}>/</span>
            <span style={{ fontFamily:F, fontSize:12.5, color:GT }}>{tr('التعليق والأداء الصوتي', 'Voice-over & voice performance')}</span>
          </nav>

          <div className="soti-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1.12fr .88fr', gap: 52, alignItems: 'center' }}>

            <div>
              {/* two audience / skill pills */}
              <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:20 }}>
                <span style={{ display:'inline-flex', alignItems:'center', gap:7, background:GS, border:`1px solid ${GL}`, color:GT, fontFamily:F, fontSize:12.5, fontWeight:700, padding:'6px 15px', borderRadius:999 }}>
                  <Target size={12} strokeWidth={2.2} /> {tr('للمبتدئين والصاعدين', 'For beginners and rising voices')}
                </span>
              </div>

              <h1 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(34px,5vw,58px)', lineHeight: 1.22, letterSpacing: -1.2, margin: '0 0 0', color: OFF }}>
                {tr('ماستركلاس التعليق', 'Voice-over')}{' '}<br />
                <span style={{ color: GT }}>{tr('والأداء الصوتي', '& Voice Performance Masterclass')}</span>
              </h1>

              <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 560, marginTop: 16, lineHeight: 1.85 }}>
                {tr(
                  'برنامج تدريبي يأخذك من تأسيس الصوت إلى التعامل مع السوق: 12 محطة متسلسلة، 13 مخرجاً صوتياً في محفظتك، ومشروع تخرّج منتَج بيد مهندس صوت — وصوتك يخرج مؤهَّلاً للنشر على تطبيق وجيز.',
                  'A training programme that takes you from vocal foundations to working the market: 12 stations in sequence, 13 voice pieces in your portfolio, and a graduation project produced by a sound engineer, so your voice comes out ready to publish on the Wajeez app.',
                )}
              </p>

              {/* feature cards — 2×2 grid with icons */}
              <div className="masar-hero-facts" style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:10, marginTop:24, maxWidth:500 }}>

                {/* 12 محطة */}
                <span style={{ display:'inline-flex', alignItems:'center', gap:9, background:'rgb(var(--k-w) / .04)', border:`1px solid ${CBR}`, padding:'10px 13px', borderRadius:11, fontFamily:F, fontSize:13, color:LT }}>
                  <Layers size={14} color={GLD} strokeWidth={2} style={{ flexShrink:0 }} />
                  <b style={{ fontFamily:FP, color:OFF, fontWeight:700 }}>12</b> {tr('محطة تدريبية متسلسلة', 'training stations in sequence')}
                </span>

                {/* 44 ساعة */}
                <span style={{ display:'inline-flex', alignItems:'center', gap:9, background:'rgb(var(--k-w) / .04)', border:`1px solid ${CBR}`, padding:'10px 13px', borderRadius:11, fontFamily:F, fontSize:13, color:LT }}>
                  <Clock size={14} color={GLD} strokeWidth={2} style={{ flexShrink:0 }} />
                  <b style={{ fontFamily:FP, color:OFF, fontWeight:700 }}>{heroHours}</b> {tr('ساعة تدريبية مكثفة', 'hours of intensive training')}
                </span>

                {/* ★ 13 مخرجاً — dominant */}
                <span style={{ display:'inline-flex', alignItems:'center', gap:9, background:'rgba(255,193,7,.11)', border:`1px solid ${GL}`, padding:'10px 13px', borderRadius:11, fontFamily:F, fontSize:13, color:GT, fontWeight:700 }}>
                  <Mic size={14} color={GLD} strokeWidth={2} style={{ flexShrink:0 }} />
                  <b style={{ fontFamily:FP, fontSize:19, color:GT, fontWeight:900, lineHeight:1 }}>13</b> {tr('مخرجاً صوتياً (ألبوم التخرج)', 'voice pieces (your graduation album)')}
                </span>

                {/* حضوري / أونلاين */}
                <span style={{ display:'inline-flex', alignItems:'center', gap:9, background:'rgb(var(--k-w) / .04)', border:`1px solid ${CBR}`, padding:'10px 13px', borderRadius:11, fontFamily:F, fontSize:13, color:LT }}>
                  <MapPin size={14} color={GLD} strokeWidth={2} style={{ flexShrink:0 }} />
                  {tr('حضوري في الاستوديو أو أونلاين (Online LIVE)', 'In-person in the studio or live online')}
                </span>

              </div>

              {/* wajeez badge — clickable link */}
              <a href="https://wajeez.com" target="_blank" rel="noopener noreferrer"
                style={{ display:'flex', alignItems:'center', gap:14, marginTop:18, background:'var(--soti-glass)', border:'1px solid rgba(255,193,7,.18)', backdropFilter:'blur(12px)', WebkitBackdropFilter:'blur(12px)', borderRadius:14, padding:'12px 16px', maxWidth:500, textDecoration:'none', cursor:'pointer', transition:'border-color .2s' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(255,193,7,.42)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,193,7,.18)')}>
                <div style={{ flexShrink:0, width:38, height:38, borderRadius:8, background:'#fff', display:'grid', placeContent:'center', padding:4 }}>
                  <img src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} style={{ width:'100%', height:'100%', objectFit:'contain' }} />
                </div>
                <div>
                  <div style={{ fontFamily:F, fontSize:13, fontWeight:700, color:OFF }}>{tr('شريك الاعتماد الرسمي — تطبيق وجيز', 'Official accreditation partner: the Wajeez app')}</div>
                  <div style={{ fontFamily:F, fontSize:11.5, color:MUT }}>{tr('أكبر مكتبة صوتية وبودكاست في الشرق الأوسط', 'The largest audiobook and podcast library in the Middle East')}</div>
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

            {/* ── hero shot ── */}
            <div className="soti-hero-shot" style={{ position:'relative', maxWidth:380, marginInline:'auto', width:'100%' }}>
              <div style={{ position:'absolute', inset:'-14% -10% -8%', borderRadius:40, background:'radial-gradient(ellipse at 50% 40%, rgba(255,193,7,.22), transparent 68%)', filter:'blur(8px)', zIndex:-1 }} />
              <div style={{ position:'relative', borderRadius:26, overflow:'hidden', border:`1px solid ${GL}`, aspectRatio:'3/4', boxShadow:'0 34px 90px rgb(var(--k-shadow) / .5)' }}>
                <img src={heroShot} alt={tr('ماستركلاس التعليق والأداء الصوتي', 'Voice-over & Voice Performance Masterclass')} fetchPriority="high"
                  style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'52% 20%', display:'block' }} />
                <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top, rgba(26,37,51,.95) 0%, rgba(26,37,51,.32) 30%, transparent 58%)' }} />
                {/* pill */}
                <span style={{ position:'absolute', top:18, insetInlineStart:18, zIndex:3, display:'inline-flex', alignItems:'center', gap:7, background:'rgba(26,37,51,.74)', backdropFilter:'blur(6px)', border:`1px solid ${GL}`, color:GLD, fontSize:11.5, fontWeight:700, fontFamily:F, padding:'7px 13px', borderRadius:999 }}>
                  <span style={{ width:6, height:6, borderRadius:'50%', background:GLD }} />
                  {tr('تسجيل داخل استوديو كاسيت', 'Recording in the Kaseet studio')}
                </span>
                {/* foot */}
                <div style={{ position:'absolute', inset:'auto 0 0 0', zIndex:3, padding:'22px 22px 24px', display:'flex', alignItems:'flex-end', justifyContent:'space-between', gap:16 }}>
                  <div>
                    <span style={{ fontFamily:FP, fontSize:38, fontWeight:700, color:GLD, lineHeight:.95 }}>13</span>
                    <span style={{ fontFamily:F, fontSize:12.5, color:'#C8D3E2', marginTop:4, display:'block' }}>{tr('مخرجاً صوتياً · ألبوم التخرج', 'voice pieces · graduation album')}</span>
                  </div>
                  <div style={{ display:'flex', alignItems:'flex-end', gap:3, height:34 }}>
                    {Array.from({ length:9 }, (_, i) => (
                      <span key={i} className="soti-vu-bar" style={{ animationDelay:`${i * 0.11}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          02. أصوات تخرّجت من الماستركلاس
      ═══════════════════════════════════════ */}
      <ReelsSection
        badge={tr('أصوات تخرّجت من الماستركلاس', 'Voices from the Masterclass')}
        heading={tr(<>أصوات تخرّجت <Gold>من الماستركلاس</Gold></>, <>Voices that graduated <Gold>from the Masterclass</Gold></>)}
        description={tr('استمع إلى أصوات متدرّبينا وشاهد ما خرج من التدريب إلى التسجيل الفعلي.', 'Listen to our trainees and hear what made it from training into real recordings.')}
        urls={SOTI_REEL_URLS}
        lightEmbed
      />

      {/* ③ محفظة الأعمال */}
      <section className="sec sec--cream" style={{ padding: '96px 0' }}>
        <div className="geo geo--halftone" style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }} />
        <div style={{ ...WRP, position: 'relative', zIndex: 3 }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(138,98,0,.09)', border: '1px solid rgba(138,98,0,.28)', color: '#8A6200', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>{tr('محفظة الأعمال', 'Portfolio')}</span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, letterSpacing: -.5, margin: '18px 0 0', color: INK }}>
              {tr(<>تتخرّج <span style={{ color: '#8A6200' }}>بألبوم</span> لا بشهادة</>, <>You graduate with <span style={{ color: '#8A6200' }}>an album</span>, not just a certificate</>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: INK2, maxWidth: 680, marginTop: 14, marginInline: 'auto', lineHeight: 1.8 }}>
              {tr('العميل لا يسأل عن شهادتك، بل يطلب أن يسمع أعمالك. هذه محفظتك عند إتمام الماستركلاس.', 'Clients don’t ask about your certificate; they ask to hear your work. This is your portfolio when you finish the Masterclass.')}
            </p>
          </div>

          {/* album table */}
          <div style={{ background: '#fff', border: '1px solid rgba(24,32,47,.10)', borderRadius: 22, boxShadow: '0 22px 60px rgba(24,32,47,.12)', overflow: 'hidden' }}>
            <div style={{ padding: '24px 28px', borderBottom: '1px solid rgba(24,32,47,.10)', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: F, fontWeight: 800, fontSize: 20, color: INK }}>{tr('محفظتك الصوتية', 'Your voice portfolio')}</div>
                <div style={{ fontFamily: F, fontSize: 13, color: INK2, marginTop: 3 }}>{tr('اثنا عشر مخرجاً من المحطات، ومشروع التخرّج المُهندَس في الاستوديو', 'Twelve pieces from the stations, plus your studio-engineered graduation project')}</div>
              </div>
              <span style={{ fontFamily: FP, fontSize: 13, fontWeight: 700, color: '#8A6200', border: '1px solid rgba(138,98,0,.32)', background: 'rgba(138,98,0,.07)', padding: '7px 15px', borderRadius: 999, whiteSpace: 'nowrap' }}>{tr('13 مخرجاً', '13 pieces')}</span>
            </div>
            {(showAllAlbum ? ALBUM_L : ALBUM_L.slice(0, 4)).map((trk, i) => (
              <div key={trk.n} className="soti-track-grid-row masar-portfolio-row" style={{
                display: 'grid', gridTemplateColumns: '44px 1fr 108px 130px', gap: 14, alignItems: 'center',
                padding: '13px 28px', borderBottom: '1px solid rgba(24,32,47,.10)',
                background: trk.hot ? 'rgba(255,193,7,.10)' : 'transparent',
                transition: 'background .2s',
              }}>
                <span style={{ fontFamily: FP, fontSize: 12.5, fontWeight: 700, color: trk.hot ? '#8A6200' : INK2 }}>{trk.n}</span>
                <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 700, color: trk.hot ? '#8A6200' : INK, lineHeight: 1.5 }}>{trk.title}</span>
                <span className="soti-track-kind" style={{ fontFamily: F, fontSize: 11.5, color: INK2, border: '1px solid rgba(24,32,47,.10)', background: 'rgba(24,32,47,.035)', padding: '3px 11px', borderRadius: 999, textAlign: 'center', whiteSpace: 'nowrap' }}>{trk.kind}</span>
                <span className="soti-track-wave" style={{ color: trk.hot ? 'rgba(138,98,0,.78)' : 'rgba(138,98,0,.34)', height: 26, display: 'block' }}
                  dangerouslySetInnerHTML={{ __html: waveThumb(50 + i) }} />
              </div>
            ))}
            {!showAllAlbum && (
              <button type="button" onClick={() => setShowAllAlbum(true)}
                style={{ display: 'block', width: '100%', padding: '13px 28px', background: 'rgba(24,32,47,.035)', border: 'none', borderBottom: '1px solid rgba(24,32,47,.10)', fontFamily: F, fontSize: 14, fontWeight: 800, color: '#8A6200', cursor: 'pointer' }}>
                {tr(<>اعرض المخرجات الـ{ALBUM.length} كاملة +</>, <>Show all {ALBUM.length} pieces +</>)}
              </button>
            )}
            <div className="soti-track-grid-row masar-portfolio-row" style={{ display: 'grid', gridTemplateColumns: '44px 1fr 108px 130px', gap: 14, alignItems: 'center', padding: '14px 28px', background: 'linear-gradient(90deg, rgba(255,193,7,.24), rgba(255,193,7,.08))', borderTop: '1px solid rgba(138,98,0,.28)' }}>
              <span style={{ fontFamily: FP, fontSize: 15, fontWeight: 700, color: '#8A6200' }}>★</span>
              <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: '#8A6200' }}>{tr('مشروع التخرّج · Demo Reel منتَج بيد مهندس صوت', 'Graduation project · demo reel produced by a sound engineer')}</span>
              <span className="soti-track-kind" style={{ fontFamily: F, fontSize: 11.5, color: '#8A6200', border: '1px solid rgba(138,98,0,.32)', background: 'rgba(138,98,0,.08)', padding: '3px 11px', borderRadius: 999, textAlign: 'center' }}>{tr('التخرّج', 'Graduation')}</span>
              <span className="soti-track-wave" style={{ color: 'rgba(138,98,0,.9)', height: 26, display: 'block' }}
                dangerouslySetInnerHTML={{ __html: waveThumb(999) }} />
            </div>
            <div style={{ padding: '20px 28px', borderTop: '1px solid rgba(24,32,47,.10)', fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8 }}>
              {tr(
                <><strong style={{ color: INK }}>الأعمال المميّزة بالذهبي</strong> هي الأكثر أثراً في السوق: فصل الرواية أوّل عمل مؤهَّل للنشر على وجيز، والملفّ التعريفي بطاقتك أمام العملاء، ومشروع التخرّج أثقل قطعة في محفظتك.</>,
                <><strong style={{ color: INK }}>The pieces highlighted in gold</strong> carry the most weight in the market: the novel chapter is your first piece eligible for publishing on Wajeez, the voice profile is your calling card with clients, and the graduation project is the heaviest piece in your portfolio.</>,
              )}
            </div>
          </div>

          {/* outcome cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18, marginTop: 40 }}>
            {OUTCOMES_L.map(oc => (
              <div key={oc.n} style={{ background: 'rgba(24,32,47,.06)', border: '1px solid rgba(24,32,47,.10)', borderRadius: 18, padding: '30px 26px' }}>
                <span style={{ display: 'block', fontFamily: FP, fontSize: 44, fontWeight: 700, lineHeight: 1, color: '#8A6200', opacity: .28 }}>{oc.n}</span>
                <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid rgba(24,32,47,.10)', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, insetInlineStart: 0, width: 32, height: 3, background: '#8A6200', borderRadius: 2 }} />
                  <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 18, lineHeight: 1.5, color: INK, marginBottom: 10 }}>{oc.title}</h4>
                  <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8 }}>{oc.desc}</p>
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
                  {tr(<>من متدرّب <span style={{ color: '#1e7a85' }}>إلى معلّق على وجيز</span></>, <>From trainee <span style={{ color: '#1e7a85' }}>to voice artist on Wajeez</span></>)}
                </h3>
                <p style={{ fontFamily: F, fontSize: 13.5, color: INK2, marginTop: 5 }}>
                  {tr('وجيز — أكبر مكتبة صوتية وبودكاست في الشرق الأوسط — هي جهة الاعتماد والمنصّة التي يصل صوتك إلى جمهورها.', 'Wajeez, the largest audiobook and podcast library in the Middle East, is both the accrediting body and the platform that takes your voice to its audience.')}
                </p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              {[
                { n:'STEP 01', t:tr('تتخرّج بعمل قابل للنشر', 'You graduate with publishable work'), d:tr('مشروع المحطة السادسة — فصل رواية كامل بجودة النشر — مبنيّ على مواصفات وجيز الفنية.', 'The station-six project, a full novel chapter at publishing quality, is built to Wajeez’s technical specs.') },
                { n:'STEP 02', t:tr('يُقيَّم صوتك فنياً', 'Your voice is technically reviewed'),      d:tr('تُسلّم عملك للمراجعة الفنية، وتصلك ملاحظات محدّدة إن احتاج الأمر تعديلاً قبل النشر.', 'You submit your work for technical review and get specific notes if anything needs fixing before publishing.') },
                { n:'STEP 03', t:tr('تبدأ بتسجيل أعمال فعلية', 'You start recording real work'), d:tr('باجتيازك التقييم تصبح مؤهَّلاً للترشيح لأعمال تسجيل على المنصّة كمعلّق صوتي.', 'Once you pass the review, you become eligible to be put forward for recording work on the platform as a voice artist.') },
              ].map(({ n, t, d }) => (
                <div key={n} style={{ background: 'rgba(24,32,47,.05)', border: '1px solid rgba(24,32,47,.09)', borderRadius: 12, padding: '16px 15px' }}>
                  <div style={{ fontFamily: FP, fontSize: 11, fontWeight: 700, color: '#1e7a85', letterSpacing: 1.2, marginBottom: 7 }}>{n}</div>
                  <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 15, marginBottom: 6, color: INK, lineHeight: 1.5 }}>{t}</h4>
                  <p style={{ fontFamily: F, fontSize: 12.5, color: INK2, lineHeight: 1.75 }}>{d}</p>
                </div>
              ))}
            </div>
            <p style={{ fontFamily: F, fontSize: 12, color: INK2, borderTop: '1px solid rgba(24,32,47,.08)', paddingTop: 16, marginTop: 18, lineHeight: 1.8 }}>
              {tr('الترشيح للأعمال مرتبط باجتياز التقييم الفني وبتوفّر مشاريع تناسب نبرة صوتك، وليس وعداً بعقد عمل. أمّا الشهادة والاعتماد فمضمونان لكلّ من يُكمل الماستركلاس.', 'Being put forward for work depends on passing the technical review and on there being projects that suit your voice; it is not a promise of a contract. The certificate and accreditation are guaranteed for everyone who completes the Masterclass.')}
            </p>
          </div>
        </div>
      </section>

      {/* ④ الطريق — 12 محطة */}
      <section id="tree" className="sec sec--tree" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999, boxShadow: '0 6px 22px rgba(255,193,7,.2)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
              {tr('منهج الماستركلاس', 'Masterclass curriculum')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, letterSpacing: -.5, margin: '18px 0 0', color: OFF }}>
              {tr(<>الطريق من التنفّس <span style={{ color: GT }}>إلى أوّل فاتورة</span></>, <>The road from breathing <span style={{ color: GT }}>to your first invoice</span></>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16.5, color: MUT, maxWidth: 680, marginTop: 14, marginInline: 'auto', lineHeight: 1.8 }}>
              {tr(
                'اثنتا عشرة محطة بترتيب مقصود، تُختَم بمشروع تخرّج منتَج بيد مهندس صوت. اختر أسلوب دراستك لترى توزيع الساعات.',
                'Twelve stations in a deliberate order, ending with a graduation project produced by a sound engineer. Choose how you want to study to see how the hours break down.',
              )}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center', maxWidth: 900, margin: '0 auto 18px' }}>
            <div role="tablist" aria-label={tr('أسلوب الدراسة', 'Study format')} style={{ display: 'inline-flex', gap: 4, background: CARD, border: `1px solid ${CBR}`, borderRadius: 999, padding: 4 }}>
              {([['onsite', tr('حضوري · 44 ساعة', 'In-person · 44 hours')], ['live', tr('أونلاين · 44 ساعة', 'Online · 44 hours')]] as const).map(([m, label]) => (
                <button key={m} role="tab" aria-selected={checkoutMode === m} onClick={() => setCheckoutMode(m)}
                  style={{ fontFamily: F, fontSize: 13, fontWeight: 800, padding: '8px 16px', borderRadius: 999, border: 'none', cursor: 'pointer',
                    background: checkoutMode === m ? GLD : 'transparent', color: checkoutMode === m ? '#1A1206' : MUT }}>
                  {label}
                </button>
              ))}
            </div>
            <button onClick={handleExpandAll}
              style={{ background: CARD, border: `1px solid ${CBR}`, color: MUT, fontFamily: F, fontSize: 13, fontWeight: 700, padding: '9px 18px', borderRadius: 999, cursor: 'pointer' }}>
              {expandAll ? tr('إغلاق جميع المحاور', 'Collapse all') : tr('فتح جميع المحاور', 'Expand all')}
            </button>
          </div>

          <p style={{ maxWidth: 900, margin: '0 auto 14px', fontFamily: F, fontSize: 13.5, color: LT, textAlign: 'center', lineHeight: 1.8 }}>
            {checkoutMode === 'onsite'
              ? tr(<>16 ساعة أساسيات حضورية + 25 ساعة ماستركلاس + 3 ساعات مشروع تخرّج = <strong style={{ color: GT }}>44 ساعة</strong></>,
                   <>16 h in-person basics + 25 h Masterclass + 3 h graduation project = <strong style={{ color: GT }}>44 hours</strong></>)
              : tr(<>12 ساعة أساسيات أونلاين + 29 ساعة ماستركلاس + 3 ساعات مشروع تخرّج = <strong style={{ color: GT }}>44 ساعة</strong></>,
                   <>12 h online basics + 29 h Masterclass + 3 h graduation project = <strong style={{ color: GT }}>44 hours</strong></>)}
          </p>
          {bands.map((band, p) => {
            const phaseOpen = openPhases.includes(p);
            const list = STATIONS.slice(band.from, band.to);
            return (
              <div key={band.label.en} style={{ maxWidth: 900, margin: '0 auto 12px' }}>
                <button type="button" aria-expanded={phaseOpen} onClick={() => togglePhase(p)}
                  style={{ width: '100%', textAlign: 'start', display: 'flex', alignItems: 'center', gap: 14, background: phaseOpen ? GS : CARD, border: `1px solid ${phaseOpen ? GL : CBR}`, borderInlineStart: `4px solid ${band.color}`, borderRadius: 14, padding: '16px 20px', cursor: 'pointer' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: F, fontSize: 16, fontWeight: 800, color: OFF }}>
                      {pick(band.label, lang)} · <span style={{ color: band.color }}>{pick(band.sub, lang)}</span>
                    </div>
                    <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginTop: 4, lineHeight: 1.7 }}>
                      {band.note.ar ? <strong style={{ color: LT }}>{pick(band.note, lang)} · </strong> : null}
                      {list.map(st => stationFor(st).title).join(tr('، ', ', '))}
                    </div>
                  </div>
                  <ChevronDown size={18} color="currentColor" style={{ color: band.color, flexShrink: 0, transform: phaseOpen ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
                </button>
                {phaseOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                    {list.map((st, localI) => {
                      const globalI = band.from + localI;
                      return <StationItem key={st.n} s={stationFor(st)} open={isOpen(globalI)} onToggle={() => toggle(globalI)} />;
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ maxWidth: 900, margin: '32px auto 0', background: `linear-gradient(160deg, rgba(255,193,7,.16), ${CARD} 54%)`, border: `1px solid ${GLD}`, borderRadius: 20, padding: '32px 30px', boxShadow: `0 0 0 1px rgba(255,193,7,.18), 0 26px 70px rgb(var(--k-shadow) / .4)` }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
                <div style={{ flexShrink: 0, width: 52, height: 52, borderRadius: 15, background: GLD, color: '#1A1206', display: 'grid', placeContent: 'center', fontSize: 22, boxShadow: '0 10px 26px rgba(255,193,7,.32)' }}>★</div>
                <div>
                  <h3 style={{ fontFamily: F, fontWeight: 800, fontSize: 22, lineHeight: 1.4, margin: 0, color: OFF }}>{tr('مشروع التخرّج الموحّد · الإنتاج الفعلي', 'The graduation project · real production')}</h3>
                  <p style={{ fontFamily: F, fontSize: 14, color: LT, marginTop: 8, maxWidth: 540, lineHeight: 1.8 }}>
                    {tr('بعد إتمام المحطات الاثنتَي عشرة تبدأ مرحلة الإنتاج الفعلي. ليست واجبات دراسية، بل تجربة تسجيل واستوديو حقيقية تخرج منها بعمل احترافي جاهز للنشر والسوق.', 'Once you finish the twelve stations, real production begins. This is not homework: it is a genuine recording and studio experience that leaves you with professional work ready for publishing and for the market.')}
                  </p>
                </div>
              </div>
              <span style={{ fontFamily: F, fontSize: 12.5, fontWeight: 700, color: GT, background: 'var(--soti-well-3)', border: `1px solid ${GL}`, padding: '7px 14px', borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0 }}>
                {tr('3 ساعات + الهندسة الصوتية', '3 hours + sound engineering')}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {[
                { n:'01', t:tr('تحليل النصّ وتفكيك الأداء', 'Script analysis & performance breakdown'), d:tr('اختيار نصّ مشروعك وتفكيكه كاملاً مع المدرّب ومهندس الصوت.', 'Choose your project script and break it down fully with the trainer and the sound engineer.') },
                { n:'02', t:tr('التوجيه المباشر على المايك', 'Live direction at the mic'),    d:tr('تدريب حيّ وتصحيح الأداء جملةً بجملة قبل التسجيل النهائي.', 'Live coaching and line-by-line correction before the final take.') },
                { n:'03', t:tr('التسجيل النهائي الاحترافي', 'The professional final recording'),     d:tr('جلسة استوديو حقيقية بشروط العمل المهني مع مهندس الصوت.', 'A real studio session under professional conditions with the sound engineer.') },
                { n:'★',  t:tr('الهندسة والتسليم', 'Engineering & delivery'),              d:tr('مكساج وماسترنج وتصدير بأعلى مواصفات البثّ العالمية.', 'Mixing, mastering and export to the highest international broadcast specs.') },
              ].map(({ n, t, d }) => (
                <div key={n} style={{ background: 'var(--soti-well-2)', border: `1px solid ${CBR}`, borderRadius: 14, padding: '16px 15px' }}>
                  <div style={{ fontFamily: FP, fontSize: 11.5, fontWeight: 700, color: GT, letterSpacing: 1, marginBottom: 6 }}>{tr('الجلسة', 'Session')} {n}</div>
                  <div style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, marginBottom: 6, color: OFF }}>{t}</div>
                  <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, lineHeight: 1.7 }}>{d}</div>
                </div>
              ))}
            </div>
            <p style={{ fontFamily: F, fontSize: 14, color: LT, marginTop: 20, lineHeight: 1.8 }}>
              {tr(
                <><strong style={{ color: GT }}>المخرج النهائي:</strong> عمل صوتي متكامل (Demo Reel) منتَج ومُهندَس بالكامل بيد مهندس صوت متخصّص، ليكون أقوى قطعة في محفظتك أمام العملاء.</>,
                <><strong style={{ color: GT }}>The final result:</strong> a complete demo reel, fully produced and engineered by a specialist sound engineer, to be the strongest piece in your portfolio for clients.</>,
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

      {/* ⑥ أسلوب الدراسة + الفوج */}
      <section className="sec sec--modes" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GS, border: `1px solid ${GL}`, color: GT, fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '6px 15px', borderRadius: 999 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD }} />
              {tr('أسلوب الدراسة', 'Study format')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
              {tr(<>اختر <span style={{ color: GT }}>أسلوب تعلّمك</span></>, <>Choose <span style={{ color: GT }}>how you learn</span></>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 620, marginTop: 14, marginInline: 'auto' }}>
              {tr('نفس المنهج، ونفس المدرّبين، ونفس مستوى التدريب — اختر الطريقة التي تناسبك.', 'Same curriculum, same trainers, same standard of training. Pick the format that suits you.')}
            </p>
          </div>

          <div className="soti-modes-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 52 }}>

            {/* بطاقة حضوري */}
            <div style={{ background: CARD, border: `1px solid rgba(255,193,7,.22)`, borderRadius: 20, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: 'clamp(22px,2.5vw,28px)', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: GLD, display: 'grid', placeContent: 'center', flexShrink: 0, boxShadow: '0 6px 16px rgba(255,193,7,.28)' }}>
                    <MapPin size={18} color="#1A1206" strokeWidth={2.2} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15.5, color: OFF }}>{tr('حضوري — استوديو كاسيت', 'In-person: Kaseet studio')}</div>
                    <div style={{ fontFamily: F, fontSize: 12, color: MUT, marginTop: 2 }}>{tr('حضور فعلي في عمّان', 'Attend in person in Amman')}</div>
                  </div>
                </div>
                <ul style={{ listStyle: 'none', display: 'grid', gap: 9, margin: 0, padding: 0 }}>
                  {(isEn ? [
                    'Hands-on training inside the Kaseet studio',
                    'Practice, recording and instant correction',
                    'Real time at the microphone and in a recording environment',
                    'Face-to-face with the trainer and your fellow trainees',
                  ] : [
                    'تدريب مباشر داخل استوديو كاسيت',
                    'تطبيق وتسجيل وتصحيح فوري',
                    'تعامل مباشر مع الميكروفون وبيئة التسجيل',
                    'تفاعل مباشر مع المدرّب والمتدرّبين',
                  ]).map(item => (
                    <li key={item} style={{ display: 'flex', gap: 10, fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.7 }}>
                      <span style={{ color: GT, fontSize: 14, marginTop: 3, flexShrink: 0 }}>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div style={{ borderTop: `1px solid rgba(255,193,7,.18)`, background: 'rgba(255,193,7,.05)', padding: '16px clamp(18px,2.5vw,24px)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD, flexShrink: 0 }} />
                  <span style={{ fontFamily: F, fontSize: 11.5, fontWeight: 700, color: GT, letterSpacing: .5 }}>{tr('الدفعات القادمة', 'Upcoming cohorts')}</span>
                </div>
                <NextCohort list={live.upcoming.onsite} running={live.running.onsite} color={GLD} onBook={bookCohort('onsite')} />
              </div>
            </div>

            {/* بطاقة مباشر تفاعلي */}
            <div style={{ background: CARD, border: `1px solid rgba(103,232,249,.22)`, borderRadius: 20, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: 'clamp(22px,2.5vw,28px)', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#67e8f9', display: 'grid', placeContent: 'center', flexShrink: 0, boxShadow: '0 6px 16px rgba(103,232,249,.22)' }}>
                    <Wifi size={18} color="#1A1206" strokeWidth={2.2} />
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15.5, color: OFF }}>{tr('أونلاين مباشر', 'Live online')}</div>
                    <div style={{ fontFamily: F, fontSize: 12, color: MUT, marginTop: 2 }}>{tr('من أي مكان في العالم العربي', 'From anywhere in the Arab world')}</div>
                  </div>
                </div>
                <ul style={{ listStyle: 'none', display: 'grid', gap: 9, margin: 0, padding: 0 }}>
                  {(isEn ? [
                    'Live sessions with the trainer in real time',
                    'Practice and one-to-one feedback during training',
                    'Session recordings available for review',
                    'Graduation project supervised directly with the sound engineer',
                  ] : [
                    'جلسات مباشرة مع المدرّب في الوقت الفعلي',
                    'تطبيق وتقييم فردي أثناء التدريب',
                    'تسجيلات الجلسات متاحة للمراجعة',
                    'مشروع التخرّج بإشراف مباشر مع مهندس الصوت',
                  ]).map(item => (
                    <li key={item} style={{ display: 'flex', gap: 10, fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.7 }}>
                      <span style={{ color: CY, fontSize: 14, marginTop: 3, flexShrink: 0 }}>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div style={{ borderTop: `1px solid rgba(103,232,249,.18)`, background: 'rgba(103,232,249,.05)', padding: '16px clamp(18px,2.5vw,24px)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#67e8f9', flexShrink: 0 }} />
                  <span style={{ fontFamily: F, fontSize: 11.5, fontWeight: 700, color: CY, letterSpacing: .5 }}>{tr('الدفعات القادمة', 'Upcoming cohorts')}</span>
                </div>
                <NextCohort list={live.upcoming.live} running={live.running.live} color="#67e8f9" onBook={bookCohort('live')} />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ⑤ مَن يُدرّبك */}
      <section className="sec sec--trainers" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
              {tr('خبراء ماستركلاس التعليق', 'Your voice-over experts')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
              {tr(<>مَن يُرشدك في <span style={{ color: GT }}>هذا المسار؟</span></>, <>Who guides you <span style={{ color: GT }}>on this track?</span></>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 16, color: MUT, maxWidth: 620, marginTop: 14, marginInline: 'auto' }}>
              {tr('معلّقون محترفون من داخل بيئة العمل الحقيقية — يمنحونك خبرة المايكرفون وتوجيه الأداء طوال رحلتك التدريبية.', 'Working voice professionals who bring real mic experience and performance direction to every step of your training.')}
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginTop: 52 }}>
            {TRAINERS_L.map(t => (
              <article key={t.name} style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 20, padding: 'clamp(22px,2.5vw,30px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  {t.img ? (
                    <div className="tr-ava">
                      <img src={t.img} alt={t.name} style={t.imgPosition ? { objectPosition: t.imgPosition } : undefined} />
                    </div>
                  ) : (
                    <div style={{ width: 88, height: 88, borderRadius: '50%', flexShrink: 0, border: '2px solid rgba(255,193,7,.32)', background: 'linear-gradient(135deg, #1A2E4A, #2D4A70)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F, fontWeight: 800, fontSize: 22, color: GLD }}>
                      {tr('يع', 'YA')}
                    </div>
                  )}
                  <div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 18, color: OFF }}>{t.name}</div>
                    <div style={{ fontFamily: F, fontSize: 12.5, color: GT, marginTop: 4, lineHeight: 1.5 }}>{t.role}</div>
                  </div>
                </div>
                <p style={{ fontFamily: F, fontSize: 13.5, color: MUT, lineHeight: 1.85, flex: 1 }}>{t.bio}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {t.chips.map(c => (
                    <span key={c} style={{ fontFamily: F, fontSize: 12, color: LT, background: 'rgb(var(--k-w) / .04)', border: `1px solid ${CBR}`, padding: '4px 11px', borderRadius: 999 }}>{c}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 34 }}>
            <a href={WA_CONSULT} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: CARD, color: OFF, border: `1px solid ${CBR}`, fontFamily: F, fontWeight: 700, fontSize: 15, padding: '13px 28px', borderRadius: 999, textDecoration: 'none' }}>
              {tr('اسأل عن جدول المدرّبين', 'Ask about the trainers’ schedule')} <Fwd size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ⑦ استفسار وتسجيل */}
      {/* ⑦ التسجيل والدفع */}
      <section id="checkout" className="sec sec--access" style={{ padding: '96px 0', scrollMarginTop: 80 }}>
        <div style={WRP}>
          <div style={SH}>
            <span style={{ display:'inline-flex', alignItems:'center', gap:8, background:GS, border:`1px solid ${GL}`, color:GT, fontFamily:F, fontSize:12.5, fontWeight:700, padding:'6px 15px', borderRadius:999 }}>
              <span style={{ width:5, height:5, borderRadius:'50%', background:GLD }} />
              {tr('خطوتك نحو السوق الصوتي', 'Your step into the voice market')}
            </span>
            <h2 style={{ fontFamily:F, fontWeight:800, fontSize:'clamp(28px,4.4vw,44px)', lineHeight:1.35, margin:'18px 0 0', color:OFF }}>
              {tr(<>استثمر في <span style={{ color:GT }}>مستقبلك الصوتي</span></>, <>Invest in <span style={{ color:GT }}>your voice career</span></>)}
            </h2>
          </div>

          {/* ── من أين تبدأ: the masterclass continues from the basics course (phase 1) ── */}
          <div style={{ maxWidth: 600, marginInline: 'auto', marginBottom: 28, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: 'rgba(103,232,249,.06)', border: '1px solid rgba(103,232,249,.25)', borderRadius: 16, padding: '14px 18px' }}>
              <CheckCircle2 size={18} color="currentColor" strokeWidth={2.2} style={{ color: CY, flexShrink: 0, marginTop: 3 }} />
              <p style={{ fontFamily: F, fontSize: 14, color: LT, lineHeight: 1.8, margin: 0 }}>
                {tr(
                  <><strong style={{ color: OFF }}>أنهيت دورة الأساسيات معنا؟</strong> ساعاتها محسوبة لك، فتنضمّ إلى الماستركلاس مباشرة وتكمل{' '}
                  <strong style={{ color: CY }}>{mcHours(checkoutMode) - 3} ساعة + 3 ساعات مشروع التخرّج</strong> فقط،
                  ونخصم لك ثمن دورة الأساسيات <strong style={{ color: CY }}>(150$)</strong>: تواصل مع مستشارتك لتتأكّد من تسجيلك وتعطيك كود الخصم الخاص بك.</>,
                  <><strong style={{ color: OFF }}>Already finished our basics course?</strong> Those hours count, so you join the Masterclass directly and complete just{' '}
                  <strong style={{ color: CY }}>{mcHours(checkoutMode) - 3} hours + the 3-hour graduation project</strong>,
                  and we deduct the price of the basics course <strong style={{ color: CY }}>($150)</strong>. Contact your advisor to confirm your enrolment and get your personal discount code.</>,
                )}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: 'rgba(255,193,7,.06)', border: `1px solid ${GL}`, borderRadius: 16, padding: '14px 18px' }}>
              <Mic size={18} color={GLD} strokeWidth={2.2} style={{ flexShrink: 0, marginTop: 3 }} />
              <p style={{ fontFamily: F, fontSize: 14, color: LT, lineHeight: 1.8, margin: 0 }}>
                <strong style={{ color: OFF }}>{tr('جديد على التعليق الصوتي؟', 'New to voice-over?')}</strong> {tr('تبدأ بـ', 'You start with the ')}{checkoutMode === 'onsite'
                  ? <a href="/courses/voiceover" style={{ color: GT, fontWeight: 700 }}>{tr('دورة الأساسيات الحضورية', 'in-person basics course')}</a>
                  : <a href="/courses/voiceover-live" style={{ color: GT, fontWeight: 700 }}>{tr('دورة الأساسيات أونلاين', 'live online basics course')}</a>}{tr('، ثمّ تنضمّ إلى الماستركلاس:', ', then join the Masterclass:')}{' '}
                <strong style={{ color: GT }}>{checkoutMode === 'onsite'
                  ? tr('16 ساعة أساسيات + 25 ساعة ماستركلاس + 3 ساعات مشروع تخرّج = 44 ساعة', '16 h basics + 25 h Masterclass + 3 h graduation project = 44 hours')
                  : tr('12 ساعة أساسيات + 29 ساعة ماستركلاس + 3 ساعات مشروع تخرّج = 44 ساعة', '12 h basics + 29 h Masterclass + 3 h graduation project = 44 hours')}</strong>.
              </p>
            </div>
          </div>

          {/* ── اختيار المسار ── */}
          <div style={{ display:'flex', justifyContent:'center', gap:12, marginBottom:36, flexWrap:'wrap' }}>
            {(['onsite', 'live'] as const).map(mode => {
              const sel = checkoutMode === mode;
              return (
                <button key={mode} onClick={() => setCheckoutMode(mode)}
                  style={{ fontFamily:F, fontWeight:700, fontSize:15, padding:'12px 28px', borderRadius:12, border:`2px solid ${sel ? GLD : CBR}`, background:sel ? GS : 'transparent', color:sel ? GT : MUT, cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}>
                  {mode === 'onsite' ? <><MapPin size={15} /> {tr('حضوري', 'In-person')}</> : <><Wifi size={15} /> {tr('مباشر أونلاين', 'Live online')}</>}
                </button>
              );
            })}
          </div>

          <div style={{ maxWidth:600, marginInline:'auto', background:'var(--soti-panel)', border:`1px solid ${GL}`, borderRadius:26, padding:'clamp(24px,3.5vw,36px)', boxShadow:'0 0 0 1px rgba(255,193,7,.12), 0 34px 70px rgba(13,11,20,.45)' }}>
            {/* السعر */}
            <div style={{ textAlign:'center', marginBottom:28 }}>
              <span style={{ fontFamily:FP, fontWeight:800, fontSize:56, color:GT }}>
                {listUSD}
              </span>
              <span style={{ fontFamily:F, fontWeight:600, fontSize:18, color:MUT, marginInlineStart:8 }}>
                {tr('دولار أمريكي', 'USD')}
              </span>
              <LocalPrice usd={listUSD} style={{ display:'block', marginTop:6, fontSize:14, color:MUT, opacity:1 }} />
            </div>

            {/* المميزات */}
            {[
              tr('12 محطة تدريبية متسلسلة', '12 training stations in sequence'),
              tr('13 تسجيلاً احترافياً بصوتك', '13 professional recordings in your voice'),
              tr('شهادة معتمدة من كاسيت وتطبيق وجيز', 'Certificate accredited by Kaseet and the Wajeez app'),
              tr('ديمو صوتي احترافي منتَج بالكامل', 'A fully produced professional demo'),
              checkoutMode === 'onsite' ? tr('حضوري في استوديو كاسيت بعمّان', 'In-person at the Kaseet studio in Amman') : tr('أونلاين مباشر من أي مكان', 'Live online from anywhere'),
            ].map((feat, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:10, background:'rgb(var(--k-w) / .03)', border:`1px solid ${CBR}`, borderRadius:10, padding:'10px 14px', marginBottom:8 }}>
                <CheckCircle2 size={15} color={GLD} strokeWidth={2.5} />
                <span style={{ fontFamily:F, fontSize:14, color:LT }}>{feat}</span>
              </div>
            ))}

            {/* إمكانية التقسيط — متاحة للمسارين */}
            <div style={{ padding:'14px 18px', borderRadius:12, background:'rgba(255,193,7,0.08)', border:'1px solid rgba(255,193,7,0.22)', margin:'16px 0 22px' }}>
              <p style={{ fontFamily:F, fontSize:13.5, color:GT, margin:0, lineHeight:1.7 }}>
                <strong>{tr('إمكانية التقسيط:', 'Pay in instalments:')}</strong>{' '}
                {tr(
                  <>ادفع {vm.deposit}$ الآن لتثبيت مقعدك، والباقي ({vm.remaining}$) على دفعتين خلال فترة الماستركلاس.</>,
                  <>Pay ${vm.deposit} now to secure your seat, and the remaining ${vm.remaining} in two payments during the Masterclass.</>,
                )}
              </p>
            </div>

            {/* زر الحجز — only when this mode has an open cohort in the admin panel */}
            {modeCohort ? (
              <>
                <button onClick={() => goCheckout(checkoutMode, modeCohort.id, 'deposit')}
                  style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, width:'100%', boxSizing:'border-box', background:GLD, color:'#0f172a', fontFamily:F, fontWeight:800, fontSize:16, padding:'16px 24px', borderRadius:14, border:'none', cursor:'pointer', boxShadow:'0 10px 30px rgba(255,193,7,.28)', marginBottom:14 }}>
                  <Lock size={16} />
                  {tr(<>احجز مقعدك – ادفع {vm.deposit}$ الآن</>, <>Book your seat – pay ${vm.deposit} now</>)}
                  <Fwd size={14} />
                </button>
                <button onClick={() => goCheckout(checkoutMode, modeCohort.id, 'full')}
                  style={{ display:'flex', alignItems:'center', justifyContent:'center', width:'100%', boxSizing:'border-box', background:'transparent', color:GT, fontFamily:F, fontWeight:800, fontSize:16, padding:'16px 24px', borderRadius:14, border:`1px solid ${GLD}`, cursor:'pointer', marginBottom:14 }}>
                  {tr(<>ادفع كاملاً {vm.full}$ ووفّر {vm.saving}$</>, <>Pay in full ${vm.full} and save ${vm.saving}</>)}
                </button>
              </>
            ) : (
              <a href={checkoutMode === 'onsite'
                ? waLink(WA_PHONE_ONSITE, tr('مرحباً، أودّ تسجيل اهتمامي بالدفعة القادمة من ماستركلاس التعليق الحضوري', 'Hello, I’d like to register my interest in the next in-person cohort of the Voice-over Masterclass'))
                : waLink(WA_PHONE_ONLINE, tr('مرحباً، أودّ تسجيل اهتمامي بالدفعة القادمة من ماستركلاس التعليق أونلاين', 'Hello, I’d like to register my interest in the next live online cohort of the Voice-over Masterclass'))}
                target="_blank" rel="noopener noreferrer"
                style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, width:'100%', boxSizing:'border-box', background:GLD, color:'#0f172a', fontFamily:F, fontWeight:800, fontSize:16, padding:'16px 24px', borderRadius:14, textDecoration:'none', marginBottom:14 }}>
                {tr('الحجز يُفتح قريباً — سجّل اهتمامك', 'Booking opens soon – register your interest')}
                <Fwd size={14} />
              </a>
            )}

            {/* الأمان */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:16, flexWrap:'wrap' }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, fontFamily:F, fontSize:12, color:MUT }}>
                <ShieldCheck size={12} color={MUT} strokeWidth={2} />
                {tr('معاملة آمنة ومشفّرة 100% عبر Stripe', '100% secure, encrypted payment via Stripe')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ⑤·٥ استشارة مجانية — WhatsApp chat mockup (بعد السعر) */}
      <section className="sec sec--consult" style={{ padding: '0 0 88px' }}>
        <div style={WRP}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: GS, border: `1px solid ${GL}`, color: GT, fontFamily: F, fontSize: 12, fontWeight: 700, padding: '5px 15px', borderRadius: 999 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: GLD, flexShrink: 0 }} />
              {tr('استشارة مجانية · دون التزام', 'Free consultation · no commitment')}
            </span>
            <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(24px,3.4vw,36px)', lineHeight: 1.4, color: OFF, margin: '16px 0 10px' }}>
              {tr(<>قبل أن تسجّل، تحدّث مع <span style={{ color: GT }}>مستشارتك</span></>, <>Before you enrol, talk to <span style={{ color: GT }}>your advisor</span></>)}
            </h2>
            <p style={{ fontFamily: F, fontSize: 15.5, color: MUT, lineHeight: 1.75, maxWidth: 520, marginInline: 'auto' }}>
              {tr('جلسة قصيرة على واتساب تُحدَّد فيها نقطة بدايتك — لكلّ مسار مستشارة مخصّصة.', 'A short WhatsApp chat to work out your starting point. Each format has its own dedicated advisor.')}
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 28 }}>
            {[
              { mode: 'onsite' as const, label: tr('الحضوري', 'In-person'), img: advisorAyaImg,  name: tr('آية القماز', 'Aya Al-Qammaz') },
              { mode: 'live'   as const, label: tr('المباشر', 'Live online'), img: advisorImg,     name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh') },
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
                <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: checkoutMode === mode ? GT : MUT }}>{label}</span>
              </button>
            ))}
          </div>

          {(() => {
            const isOnsite = checkoutMode === 'onsite';
            const advisor = isOnsite
              ? { name: tr('آية القماز', 'Aya Al-Qammaz'), role: tr('مستشارة المسار الحضوري', 'In-person track advisor'), img: advisorAyaImg,
                  msg: tr('أهلاً 👋 أنا آية، مستشارة ماستركلاس التعليق الحضوري. أخبرني عن مستواك الصوتي الحالي، وأساعدك تختار نقطة البداية الصح.', 'Hi 👋 I’m Aya, advisor for the in-person Voice-over Masterclass. Tell me where your voice is at right now, and I’ll help you pick the right starting point.'),
                  link: waLink(WA_PHONE_ONSITE, tr('مرحباً، أودّ حجز استشارة مجانية عن ماستركلاس التعليق الحضوري', 'Hello, I’d like to book a free consultation about the in-person Voice-over Masterclass')) }
              : { name: tr('ياقوت الخشاشنة', 'Yaqout Al-Khashashneh'), role: tr('مستشارة المسار المباشر', 'Live online track advisor'), img: advisorImg,
                  msg: tr('أهلاً 👋 أنا ياقوت، مستشارة ماستركلاس التعليق المباشر. أخبرني عن مستواك الصوتي الحالي، وأساعدك تختار نقطة البداية الصح.', 'Hi 👋 I’m Yaqout, advisor for the live online Voice-over Masterclass. Tell me where your voice is at right now, and I’ll help you pick the right starting point.'),
                  link: WA_CONSULT };
            return (
              <div style={{ maxWidth: 480, marginInline: 'auto', borderRadius: 20, overflow: 'hidden', boxShadow: '0 24px 64px rgb(var(--k-shadow) / .55), 0 0 0 1px rgb(var(--k-w) / 0.07)', border: '1px solid rgb(var(--k-w) / 0.08)' }}>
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
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgb(var(--k-w) / 0.025) 1px, transparent 1px)', backgroundSize: '20px 20px', pointerEvents: 'none' }} />
                  <div style={{ position: 'relative', maxWidth: '82%', background: '#1F2C34', borderRadius: '0 14px 14px 14px', padding: '10px 14px 8px', marginRight: 'auto' }}>
                    <div style={{ position: 'absolute', top: 0, right: '100%', width: 0, height: 0, borderStyle: 'solid', borderWidth: '0 8px 8px 0', borderColor: `transparent #1F2C34 transparent transparent` }} />
                    <p style={{ fontFamily: F, fontSize: 14.5, color: '#E9EEF1', lineHeight: 1.7, margin: 0 }} dir={dir}>{advisor.msg}</p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 5 }}>
                      <span style={{ fontFamily: F, fontSize: 10.5, color: '#8696A0' }}>{tr('الآن', 'now')}</span>
                      <svg width="14" height="9" viewBox="0 0 16 10" fill="none"><path d="M1 5l3.5 3.5L10 1M6 5l3.5 3.5L15 1" stroke="#53BDEB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                  </div>
                </div>
                <a href={advisor.link} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#1F2C34', padding: '10px 12px', textDecoration: 'none', borderTop: '1px solid rgb(var(--k-w) / 0.06)', cursor: 'pointer' }}>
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

      {/* ⑧ الأسئلة */}
      <section id="consult" className="sec sec--advisor" style={{ padding: '96px 0' }}>
        <div style={WRP}>
          <div style={{ marginTop: 0 }}>
            <div style={SH}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: GLD, color: '#1A1206', fontFamily: F, fontSize: 12.5, fontWeight: 700, padding: '7px 16px', borderRadius: 999 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1A1206' }} />
                {tr('أسئلة متكرّرة', 'FAQ')}
              </span>
              <h2 style={{ fontFamily: F, fontWeight: 800, fontSize: 'clamp(28px,4.4vw,44px)', lineHeight: 1.35, margin: '18px 0 0', color: OFF }}>
                {tr(<>قبل أن <span style={{ color: GT }}>تسأل</span></>, <>Before you <span style={{ color: GT }}>ask</span></>)}
              </h2>
            </div>
            <div style={{ maxWidth: 840, margin: '48px auto 0' }}>
              {FAQS_L.map((faq, i) => <FaqItem key={i} q={faq.q} a={faq.a} />)}
            </div>
          </div>
        </div>
      </section>


      {/* ── sticky CTA (mobile only, hides when #checkout is visible) ── */}
      {stickyVisible && (
        <div className="soti-sticky-cta" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, padding: '10px 16px 16px', paddingBottom: 'max(16px, env(safe-area-inset-bottom))', background: 'var(--soti-sticky)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderTop: '1px solid rgb(var(--k-w) / 0.08)' }}>
          <button
            onClick={scrollToCheckout}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, width: '100%', boxSizing: 'border-box', background: GLD, color: '#0f172a', fontFamily: F, fontWeight: 800, fontSize: 15, padding: '14px 20px', borderRadius: 14, border: 'none', cursor: 'pointer', boxShadow: '0 6px 20px rgba(255,193,7,.28)' }}>
            <Lock size={15} />
            {tr('احجز مقعدك في الماستركلاس', 'Book your seat in the Masterclass')}
            <Fwd size={14} />
          </button>
        </div>
      )}
      <style>{`@media (min-width:769px) { .soti-sticky-cta { display:none !important; } }`}</style>
    </div>
  );
}
