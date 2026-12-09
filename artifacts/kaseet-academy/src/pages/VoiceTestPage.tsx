/**
 * سمّعنا صوتك — free voice evaluation (/voice-test).
 *
 * Flow: pick a field → record 20–90 s (instant in-browser measurements) →
 * name + WhatsApp + consent → upload. The server stores the audio in R2 and
 * returns ONE code: the submission reference and a single-use 20% discount on
 * the Voiceover Basics course, which goes live for 7 days when the report is sent.
 *
 * Bilingual: the reading passages stay Arabic in both languages (the academy trains
 * Arabic voices) and always render right-to-left; everything around them is translated.
 */
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Copy, Check, Activity, ShieldCheck, CircleCheck } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLang, pick, type Bi } from '@/i18n/LanguageContext';
import wajeezLogo from '@assets/optimized/wajeez-logo-160.webp';
import heroImage from '@assets/optimized/voice-hero-1400.webp';
import { SCRIPTS, READS, GEO, WHATSAPP_SVG, type Category } from './voice-test/content';
import { analyzeRecording, type MetricCard } from './voice-test/analysis';
import './voice-test/voice-test.css';

const WA_NUMBER = '962771052222';
const MIN_SEC = 20;
const MAX_SEC = 90;
const DISCOUNT_TEXT: Bi = { ar: 'خصم 20% على دورة أساسيات التعليق الصوتي', en: '20% off the Voice-over Basics course' };

type Opt<K extends string = string> = { k: K; t: Bi; s?: Bi };

const CATEGORIES: Opt<Category>[] = [
  { k: 'ads', t: { ar: 'الإعلانات والترويج', en: 'Ads & promos' }, s: { ar: 'تجاري · راديو · برومو', en: 'Commercial · radio · promo' } },
  { k: 'doc', t: { ar: 'الوثائقي والسرد', en: 'Documentary & narration' }, s: { ar: 'أفلام · تعليق سردي', en: 'Films · narrative voice-over' } },
  { k: 'dub', t: { ar: 'الدبلجة وأداء الشخصيات', en: 'Dubbing & character work' }, s: { ar: 'دراما · أنيميشن · ألعاب', en: 'Drama · animation · games' } },
  { k: 'corp', t: { ar: 'التسجيلات المؤسسية', en: 'Corporate recordings' }, s: { ar: 'رد آلي · فيديو تعريفي', en: 'IVR · explainer video' } },
];
const LEVELS: Opt[] = [
  { k: 'l1', t: { ar: 'مبتدئ تماماً', en: 'Complete beginner' }, s: { ar: 'لم أتدرّب ولم أسجّل من قبل', en: "I've never trained or recorded" } },
  { k: 'l2', t: { ar: 'جرّبت بنفسي', en: "I've tried on my own" }, s: { ar: 'سجّلت محاولات دون تدريب', en: "I've recorded a few takes, no training" } },
  { k: 'l3', t: { ar: 'تدرّبت سابقاً', en: "I've trained before" }, s: { ar: 'لديّ تدريب أو أعمال منشورة', en: 'I have training or published work' } },
];
const GOALS: Opt[] = [
  { k: 'g1', t: { ar: 'هواية وتطوير ذات', en: 'Hobby & self-development' } }, { k: 'g2', t: { ar: 'مصدر دخل إضافي', en: 'A side income' } },
  { k: 'g3', t: { ar: 'تحويل مهني كامل', en: 'A full career change' } }, { k: 'g4', t: { ar: 'متطلَّب في عملي الحالي', en: 'Needed for my current job' } },
];
const WHENS: Opt[] = [
  { k: 'w1', t: { ar: 'في الدفعة القادمة', en: 'With the next cohort' } }, { k: 'w2', t: { ar: 'خلال ثلاثة أشهر', en: 'Within three months' } },
  { k: 'w3', t: { ar: 'أستكشف فقط حالياً', en: 'Just exploring for now' } },
];
/** `name` (Arabic) is what is sent to the team with the submission. */
const DIAL: { code: string; name: string; en: string }[] = [
  { code: '962', name: 'الأردن', en: 'Jordan' }, { code: '966', name: 'السعودية', en: 'Saudi Arabia' }, { code: '971', name: 'الإمارات', en: 'UAE' },
  { code: '965', name: 'الكويت', en: 'Kuwait' }, { code: '974', name: 'قطر', en: 'Qatar' }, { code: '973', name: 'البحرين', en: 'Bahrain' },
  { code: '968', name: 'عُمان', en: 'Oman' }, { code: '20', name: 'مصر', en: 'Egypt' }, { code: '964', name: 'العراق', en: 'Iraq' },
  { code: '970', name: 'فلسطين', en: 'Palestine' }, { code: '961', name: 'لبنان', en: 'Lebanon' }, { code: '963', name: 'سوريا', en: 'Syria' },
  { code: '218', name: 'ليبيا', en: 'Libya' }, { code: '216', name: 'تونس', en: 'Tunisia' }, { code: '213', name: 'الجزائر', en: 'Algeria' },
  { code: '212', name: 'المغرب', en: 'Morocco' }, { code: '249', name: 'السودان', en: 'Sudan' }, { code: '967', name: 'اليمن', en: 'Yemen' },
  { code: '222', name: 'موريتانيا', en: 'Mauritania' }, { code: '252', name: 'الصومال', en: 'Somalia' },
];

/** Recorder status lines (kept as keys so a language switch re-renders them). */
const REC_STATUS = {
  intro: { ar: 'اقرأ النصَّين مرّة قبل أن تسجّل. لا نبحث عن أداء مثالي، بل عن خامة صوتك الحقيقية.', en: "Read both scripts once before you record. We're not after a perfect performance — just your real voice." },
  unsupported: { ar: 'هذا المتصفّح لا يدعم التسجيل. جرّب Chrome أو Safari بآخر إصدار، أو أرسل تسجيلك على واتساب.', en: "This browser can't record. Try the latest Chrome or Safari, or send your recording on WhatsApp." },
  noMic: { ar: 'لم نستطع الوصول إلى الميكروفون. اسمح للمتصفّح باستخدامه ثمّ أعد المحاولة، أو أرسل تسجيلك على واتساب.', en: "We couldn't reach your microphone. Allow the browser to use it and try again, or send your recording on WhatsApp." },
  startFail: { ar: 'تعذّر بدء التسجيل على هذا المتصفّح. جرّب Chrome أو Safari بآخر إصدار، أو أرسل تسجيلك على واتساب.', en: "Recording couldn't start in this browser. Try the latest Chrome or Safari, or send your recording on WhatsApp." },
  empty: { ar: 'لم يصلنا صوت من الميكروفون. تأكّد أنّه غير مكتوم ومسموح للمتصفّح، ثمّ أعِد المحاولة.', en: "No sound came through from the mic. Check it isn't muted and the browser is allowed to use it, then try again." },
  tooShort: { ar: 'التسجيل أقصر من عشرين ثانية، وهذا لا يكفي للتقييم. اضغط الميكروفون وأعِد المحاولة.', en: "That take is under twenty seconds — not enough to evaluate. Tap the mic and try again." },
  done: { ar: 'تمّ التسجيل. استمع إليه، وإن لم يعجبك أعِد المحاولة متى شئت.', en: "Recorded. Have a listen — if you're not happy, record again as often as you like." },
  noAnalysis: { ar: 'سُجّل صوتك، لكن تعذّر حساب القياسات الفورية على هذا الجهاز. تابع بلا قلق: المدرّب يسمع التسجيل نفسه.', en: "Your voice was recorded, but instant measurements aren't available on this device. No problem — the coach listens to the recording itself." },
  recording: { ar: 'جارٍ التسجيل… اقرأ بطبيعتك (20 ثانية على الأقلّ)', en: 'Recording… read naturally (at least 20 seconds)' },
  enough: { ar: 'ممتاز، هذا يكفي للتقييم. أكمل القراءة ثمّ اضغط للإيقاف.', en: "Great, that's enough to evaluate. Finish reading, then tap to stop." },
} satisfies Record<string, Bi>;
type RecStatus = keyof typeof REC_STATUS;

const FORM_ERR = {
  noTake: { ar: 'لم يصلنا تسجيل صالح بعد. ارجع إلى خطوة التسجيل وسجّل عشرين ثانية على الأقلّ.', en: "We don't have a valid recording yet. Go back to the recording step and record at least twenty seconds." },
  name: { ar: 'اكتب اسمك حتى يصلك التقرير باسمك.', en: 'Enter your name so the report is addressed to you.' },
  phone: { ar: 'تأكّد من رقم الواتساب: اكتبه بدون الصفر الأوّل، مثل 791234567.', en: 'Check your WhatsApp number: enter it without the leading zero, e.g. 791234567.' },
  consent: { ar: 'نحتاج موافقتك على معالجة التسجيل حتى نُقيّمه.', en: 'We need your consent to process the recording before we can evaluate it.' },
} satisfies Record<string, Bi>;
type FormErr = keyof typeof FORM_ERR;

const UPLOAD_ERR = {
  network: { ar: 'يبدو أنّ الاتصال انقطع. تأكّد من الإنترنت ثمّ أعد الإرسال.', en: 'Looks like the connection dropped. Check your internet and send again.' },
  timeout: { ar: 'استغرق الإرسال وقتاً أطول من المعتاد. أعد المحاولة.', en: 'Sending took longer than usual. Please try again.' },
  generic: { ar: 'تعذّر إرسال عيّنتك الآن. جرّب بعد قليل.', en: "We couldn't send your sample right now. Please try again shortly." },
} satisfies Record<string, Bi>;

const waLink = (text?: string) => `https://wa.me/${WA_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const toBase64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Server message (as sent) or one of our own bilingual messages. */
type Upload = { state: 'idle' } | { state: 'sending'; pct: number } | { state: 'error'; message: string | Bi };

function Geo({ index }: { index: number }) {
  const g = GEO[index];
  return g ? <div className={g.cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: g.svg }} /> : null;
}

function Options<T extends string>({ items, value, onChange, row, label }: {
  items: Opt<T>[]; value: T; onChange: (k: T) => void; row?: boolean; label: string;
}) {
  const { lang } = useLang();
  return (
    <div className={`opts${row ? ' rowb' : ''}`} role="radiogroup" aria-label={label}>
      {items.map((o) => (
        <button key={o.k} type="button" role="radio" aria-checked={value === o.k}
          className={`opt${value === o.k ? ' on' : ''}`} onClick={() => onChange(o.k)}>
          <span className="ot">{pick(o.t, lang)}</span>{o.s && <span className="os">{pick(o.s, lang)}</span>}
        </button>
      ))}
    </div>
  );
}

const EVALUATORS: { img: string; name: Bi; role: Bi; bio: Bi; judge: Bi }[] = [
  {
    img: 'evaluator-omar.jpg',
    name: { ar: 'عمر الدرابكة', en: 'Omar Al-Darabkeh' },
    role: { ar: 'معلّق صوتي محترف ومدرّب أداء', en: 'Professional voice-over artist & performance coach' },
    bio: { ar: 'مئات الأفلام الوثائقية والإعلانات لكبرى المؤسسات في الخليج · دبلوم إعلام من فلوريدا · 12+ سنة.', en: 'Hundreds of documentaries and ads for major Gulf organisations · media diploma from Florida · 12+ years.' },
    judge: { ar: 'الأداء والمجالات التجارية', en: 'Performance & commercial work' },
  },
  {
    img: 'evaluator-rana.jpg',
    name: { ar: 'رنا العزام', en: 'Rana Al-Azzam' },
    role: { ar: 'إعلامية ومختصّة في التدقيق اللغوي', en: 'Broadcaster & Arabic language editor' },
    bio: { ar: 'معدّة ومقدّمة برامج فضائية وإذاعية · مدقّقة لغوية في مجمع اللغة العربية · بكالوريوس لغة عربية من اليرموك.', en: 'TV and radio producer and presenter · language editor at the Arabic Language Academy · BA in Arabic, Yarmouk University.' },
    judge: { ar: 'سلامة النطق والمخارج', en: 'Pronunciation & articulation' },
  },
  {
    img: 'evaluator-yasar.jpg',
    name: { ar: 'يسار عبده', en: 'Yasar Abdo' },
    role: { ar: 'مدرّبة إعلامية وخبيرة تعليق صوتي', en: 'Media trainer & voice-over expert' },
    bio: { ar: 'معتمدة لدى الأمم المتحدة · بكالوريوس اللغة الإنجليزية وعلم الأصوات · 20+ سنة.', en: 'Accredited by the United Nations · BA in English and phonetics · 20+ years.' },
    judge: { ar: 'مدى الصوت وتلوينه', en: 'Vocal range & colour' },
  },
  {
    img: 'evaluator-engineer.jpg',
    name: { ar: 'سامر حواشين', en: 'Samer Hawashin' },
    role: { ar: 'مهندس الصوت · هندسة الصوت والإنتاج', en: 'Sound engineer · audio engineering & production' },
    bio: { ar: 'مسؤول الجودة التقنية في استوديو كاسيت · التسجيل والمكساج والماسترنج وتجهيز ملفّات البثّ.', en: 'Head of technical quality at the Kaseet studio · recording, mixing, mastering and broadcast delivery.' },
    judge: { ar: 'الجودة التقنية للتسجيل', en: 'Technical recording quality' },
  },
];

export default function VoiceTestPage() {
  const { tr, isEn, lang, dir } = useLang();
  usePageMeta({
    title: { ar: 'سمّعنا صوتك — تقييم صوتي مجاني', en: 'Test your voice — free voice evaluation' },
    description: {
      ar: 'سجّل دقيقة بصوتك، ويرسل لك مدرّب خلال 48 ساعة تقريراً يحدّد المجالات الأنسب لصوتك ومن أين تبدأ، مع خصم 20% على دورة أساسيات التعليق الصوتي.',
      en: 'Record one minute of your voice and a coach sends you a report within 48 hours on the fields that suit your voice best and where to start — plus 20% off the Voice-over Basics course.',
    },
  });
  const arrow = isEn ? '→' : '←';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [cat, setCat] = useState<Category>('ads');
  const [lvl, setLvl] = useState('l1');
  const [goal, setGoal] = useState('g1');
  const [when, setWhen] = useState('w1');

  // Recorder
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recStatus, setRecStatus] = useState<RecStatus>('intro');
  const [take, setTake] = useState<{ blob: Blob; url: string; seconds: number } | null>(null);
  const [cards, setCards] = useState<MetricCard[] | null>(null);
  const metricsRef = useRef<Record<string, string | number>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ stream?: MediaStream; rec?: MediaRecorder; ac?: AudioContext; raf?: number; tick?: number; t0?: number; chunks: Blob[] }>({ chunks: [] });

  // Form + upload
  const [name, setName] = useState('');
  const [dial, setDial] = useState('962');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [formErr, setFormErr] = useState<FormErr | ''>('');
  const [upload, setUpload] = useState<Upload>({ state: 'idle' });
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const studioRef = useRef<HTMLElement>(null);

  const goTo = (n: 1 | 2 | 3 | 4) => {
    setStep(n);
    requestAnimationFrame(() => studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // ── Waveform canvas ────────────────────────────────────
  const idleWave = () => {
    const cv = canvasRef.current; if (!cv) return;
    const r = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r;
    const cx = cv.getContext('2d'); if (!cx) return;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.strokeStyle = 'rgba(255,193,7,.26)'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(0, cv.height / 2); cx.lineTo(cv.width, cv.height / 2); cx.stroke();
  };
  useEffect(() => { if (step === 2 && !recording) idleWave(); }, [step, recording]);

  const stopAll = () => {
    const l = live.current;
    if (l.tick) window.clearInterval(l.tick);
    if (l.raf) cancelAnimationFrame(l.raf);
    l.stream?.getTracks().forEach((t) => t.stop());
    l.ac?.close().catch(() => {});
    live.current = { chunks: l.chunks, rec: l.rec, t0: l.t0 };
  };
  useEffect(() => () => { stopAll(); if (take) URL.revokeObjectURL(take.url); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const failStart = (msg: RecStatus) => { stopAll(); setRecording(false); setRecStatus(msg); };

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecStatus('unsupported');
      return;
    }
    let stream: MediaStream;
    try {
      // Raw voice for the coach: no echo cancellation / noise suppression / auto gain.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    } catch {
      setRecStatus('noMic');
      return;
    }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
      .find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 });
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      failStart('startFail');
      return;
    }

    if (take) URL.revokeObjectURL(take.url);
    setTake(null); setCards(null); metricsRef.current = {};
    const chunks: Blob[] = [];
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    const analyser = ac.createAnalyser(); analyser.fftSize = 256;
    ac.createMediaStreamSource(stream).connect(analyser);
    const bins = analyser.frequencyBinCount, data = new Uint8Array(bins);
    live.current = { stream, rec, ac, chunks, t0: Date.now() };

    const draw = () => {
      const cv = canvasRef.current, cx = cv?.getContext('2d');
      if (!cv || !cx || rec.state !== 'recording') return;
      live.current.raf = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(data);
      cx.clearRect(0, 0, cv.width, cv.height);
      const n = 64, bw = cv.width / n;
      for (let i = 0; i < n; i++) {
        const v = data[Math.floor((i * bins) / n)] / 255, h = Math.max(2, v * cv.height * 0.86);
        cx.fillStyle = `rgba(255,193,7,${(0.32 + v * 0.68).toFixed(2)})`;
        cx.fillRect(i * bw + bw * 0.22, (cv.height - h) / 2, bw * 0.56, h);
      }
    };

    rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    rec.onstop = async () => {
      const seconds = (Date.now() - (live.current.t0 ?? Date.now())) / 1000;
      const blob = new Blob(chunks, { type: (rec.mimeType || mime || 'audio/webm').split(';')[0] });
      if (!blob.size) { setRecStatus('empty'); return; }
      const url = URL.createObjectURL(blob);
      if (seconds < MIN_SEC) {
        setTake({ blob, url, seconds: 0 });
        setRecStatus('tooShort');
        return;
      }
      setTake({ blob, url, seconds });
      setRecStatus('done');
      try {
        const a = await analyzeRecording(blob);
        metricsRef.current = a.metrics;
        setCards(a.cards);
      } catch {
        setRecStatus('noAnalysis');
      }
    };

    try { rec.start(250); } catch {
      failStart('startFail');
      return;
    }
    setRecording(true); setElapsed(0);
    setRecStatus('recording');
    // Re-size the canvas once it is laid out, then start drawing.
    requestAnimationFrame(() => { idleWave(); draw(); });
    live.current.tick = window.setInterval(() => {
      const s = Math.floor((Date.now() - (live.current.t0 ?? Date.now())) / 1000);
      setElapsed(s);
      if (s === MIN_SEC) setRecStatus('enough');
      if (s >= MAX_SEC) stopRecording();
    }, 250);
  }

  function stopRecording() {
    const rec = live.current.rec;
    if (rec && rec.state === 'recording') rec.stop();
    stopAll();
    setRecording(false);
  }

  const validTake = take && take.seconds >= MIN_SEC ? take : null;

  // ── Submit ─────────────────────────────────────────────
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr('');
    if (!validTake) { setFormErr('noTake'); return; }
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) { setFormErr('name'); return; }
    const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
    if (digits.length < 7 || digits.length > 12) { setFormErr('phone'); return; }
    if (!consent) { setFormErr('consent'); return; }

    const meta = {
      name: cleanName, phone: dial + digits,
      country: DIAL.find((d) => d.code === dial)?.name,
      category: cat, level: lvl, goal, when,
      durationSec: Math.round(validTake.seconds * 10) / 10,
      metrics: metricsRef.current, consent: true,
    };
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/voice-evaluation');
    xhr.setRequestHeader('Content-Type', validTake.blob.type || 'application/octet-stream');
    xhr.setRequestHeader('X-Voice-Meta', toBase64Url(JSON.stringify(meta)));
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setUpload({ state: 'sending', pct: Math.round((ev.loaded / ev.total) * 100) }); };
    const failWith = (message: string | Bi) => setUpload({ state: 'error', message });
    xhr.onerror = () => failWith(UPLOAD_ERR.network);
    xhr.ontimeout = () => failWith(UPLOAD_ERR.timeout);
    xhr.onload = () => {
      let body: { ok?: boolean; code?: string; message?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON error page */ }
      if (xhr.status === 201 && body.code) {
        setCode(body.code); setUpload({ state: 'idle' }); goTo(4);
      } else {
        failWith(body.message || UPLOAD_ERR.generic);
      }
    };
    xhr.timeout = 120_000;
    setUpload({ state: 'sending', pct: 0 });
    xhr.send(validTake.blob);
  }

  async function copyCode() {
    try { await navigator.clipboard.writeText(code); } catch { /* older browsers: the code is visible to copy by hand */ }
    setCopied(true); window.setTimeout(() => setCopied(false), 1800);
  }

  const sending = upload.state === 'sending';
  const script = SCRIPTS[cat];
  const catOpt = CATEGORIES.find((c) => c.k === cat);
  const catName = catOpt ? pick(catOpt.t, lang) : '';
  const discount = pick(DISCOUNT_TEXT, lang);

  return (
    <div className="vt" dir={dir}>
      {/* ═══ HERO ═══ */}
      <header className="hero">
        <div className="hero-img"><img src={heroImage} width={1400} height={933} alt={tr('متدرّبة تسجّل داخل غرفة صوتية معالجة في استوديو كاسيت', 'A trainee recording in a treated vocal booth at the Kaseet studio')} style={{ transform: isEn ? 'none' : 'scaleX(-1)' }} fetchPriority="high" /></div>
        <div className="hero-in">
          <div className="hero-box">
            <span className="eyebrow"><i /> {tr('تقييم صوتي مجاني · يسمعه مدرّب لا خوارزمية', 'Free voice evaluation · heard by a coach, not an algorithm')}</span>
            <h1>{tr(<>اخفض صوت العالم... <span>وارفع صوتك</span></>, <>Turn the world down… <span>turn your voice up</span></>)}</h1>
            <p className="hero-lead">
              {tr(
                <>سجّل دقيقة بصوتك. مدرّب حقيقي يسمعها ويرسل لك خلال <b>48 ساعة</b> أين يلمع صوتك ومن أين تبدأ،
                  ومعها <b>قياسات تقنية فورية</b> على الشاشة، و<b>{discount}</b>.</>,
                <>Record one minute of your voice. A real coach listens and tells you within <b>48 hours</b> where your voice shines and where to start —
                  plus <b>instant technical measurements</b> on screen and <b>{discount}</b>.</>,
              )}
            </p>
            <div className="hero-cta">
              <a className="btn btn-gold" href="#studio">{tr('ابدأ التقييم — مجاناً', 'Start the evaluation — free')} <span className="ar">{arrow}</span></a>
              <a className="btn btn-ghost" href="#what">{tr('ماذا في التقرير؟', "What's in the report?")} <span className="ar">{arrow}</span></a>
            </div>
            <p className="hero-note">{tr('لا بطاقة ولا التزام. صوتك ورقم واتساب فقط.', 'No card, no commitment. Just your voice and a WhatsApp number.')}</p>
            <div className="wj-chip">
              <span className="tile"><img src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} width={38} height={38} /></span>
              <span><span className="c1">{tr('كاسيت أكاديمي · شريك أكاديمي لتطبيق وجيز', 'Kaseet Academy · academic partner of the Wajeez app')}</span>
                <span className="c2">{tr('شهادة معتمدة لكل خريج', 'An accredited certificate for every graduate')}</span></span>
            </div>
          </div>
        </div>
      </header>

      {/* ═══ STATS ═══ */}
      <div className="stats"><div className="stats-in">
        <div className="stt"><b>+2,000</b><span>{tr('صوت قيّمناه', 'voices evaluated')}</span></div>
        <div className="stt"><b>5</b><span>{tr('معايير في كلّ تقرير', 'criteria in every report')}</span></div>
        <div className="stt"><b>48</b><span>{tr('ساعة لتسليم تقريرك', 'hours to deliver your report')}</span></div>
        <div className="stt"><b>4</b><span>{tr('مقيّمين في لجنة التقييم', 'evaluators on the panel')}</span></div>
      </div></div>

      {/* ═══ WHAT ═══ */}
      <section className="sec sec--what" id="what">
        <Geo index={0} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow-ghost">{tr('قبل أن تسجّل', 'Before you record')}</span>
            <h2 className="sec-title">{tr(<>ماذا ستستلم <span>بالتحديد</span>؟</>, <>What exactly <span>will you get</span>?</>)}</h2>
            <p className="sec-sub">{tr('ليس تقييماً عامّاً بعبارات مجاملة، بل قراءة مبنيّة على خمسة معايير يسمعها مدرّب متخصّص.', 'Not a vague, polite review — a reading built on five criteria, heard by a specialist coach.')}</p>
          </div>
          <div className="crit rv">
            <div className="cr"><div className="n">01</div><h4>{tr('سلامة مخارج الحروف', 'Clean articulation')}</h4><p>{tr('وضوح النطق، والحروف التي تحتاج ضبطاً، والإدغام غير المقصود.', 'Clarity of speech, letters that need work, and sounds that blur together.')}</p></div>
            <div className="cr"><div className="n">02</div><h4>{tr('إدارة النفس والوقفات', 'Breath & pauses')}</h4><p>{tr('ثبات النفس، ومواضع الوقف، والقدرة على الجمل الطويلة.', 'Steady breath, where you pause, and how you handle long sentences.')}</p></div>
            <div className="cr"><div className="n">03</div><h4>{tr('مدى صوتك وتلوينه', 'Range & colour')}</h4><p>{tr('مدى صوتك، وقدرتك على تغيير النبرة عند الطلب لا بالمصادفة.', 'Your vocal range, and changing tone on purpose rather than by accident.')}</p></div>
            <div className="cr"><div className="n">04</div><h4>{tr('ثبات الإيقاع', 'Steady pace')}</h4><p>{tr('ثبات السرعة، والرتابة، والإيقاع الطبيعي في القراءة.', 'Consistent speed, monotony, and a natural reading rhythm.')}</p></div>
            <div className="cr"><div className="n">05</div><h4>{tr('الملاءمة للمجال', 'Fit for the field')}</h4><p>{tr('مدى مناسبة خامة صوتك للمجال الذي اخترته تحديداً.', 'How well your natural voice suits the specific field you chose.')}</p></div>
          </div>
          <div className="what-x rv">
            <div><h4>{tr('ترتيب المجالات الأنسب لصوتك', 'The fields that suit your voice, ranked')}</h4>
              <p>{tr('من بين الإعلانات، والوثائقي، والدبلجة، والكتب الصوتية، والتسجيلات المؤسسية، مرتَّبة بحسب ما يخدم خامة صوتك فعلاً.', 'Ads, documentary, dubbing, audiobooks and corporate recordings — ranked by what genuinely suits your voice.')}</p></div>
            <div><h4>{tr('نقطة بدايتك الصحيحة', 'Your right starting point')}</h4>
              <p>{tr('أيّ برنامج يناسبك، ومن أيّ وحدة تبدأ بالضبط، لا توصية عامّة.', 'Which programme fits you and exactly which module to start with — not a generic recommendation.')}</p></div>
          </div>
          <div className="honest rv">
            <span className="hi"><ShieldCheck size={22} /></span>
            <p>{tr('وإن كان صوتك لا يخدم التعليق الصوتي، سنقول لك ذلك صريحاً، ونرشّح لك المجال الذي يخدمه فعلاً، سواء كان الخطابة أو التقديم التلفزيوني.', "And if your voice isn't suited to voice-over, we'll tell you plainly — and point you to the field that does suit it, whether that's public speaking or TV presenting.")}</p>
          </div>
        </div>
      </section>

      {/* ═══ STUDIO ═══ */}
      <section className="sec sec--studio" id="studio" ref={studioRef}>
        <Geo index={1} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow"><i /> {tr('الاستوديو التفاعلي', 'The interactive studio')}</span>
            <h2 className="sec-title">{tr(<>دقيقة واحدة <span>وتعرف موقعك</span></>, <>One minute <span>to know where you stand</span></>)}</h2>
            <p className="sec-sub">{tr('ثلاث خطوات: تُعرّفنا على هدفك، ثمّ تسجّل، ثمّ تستلم قياساتك وكود خصمك.', 'Three steps: tell us your goal, record, then get your measurements and discount code.')}</p>
          </div>

          <div className="console rv">
            {step < 4 && (
              <div className="steps" aria-label={tr(`الخطوة ${step} من 3`, `Step ${step} of 3`)}>
                {[tr('هدفك', 'Your goal'), tr('التسجيل', 'Recording'), tr('بياناتك', 'Your details')].map((label, i) => (
                  <span key={i} style={{ display: 'contents' }}>
                    <div className={`stp${i + 1 <= step ? ' on' : ''}`} aria-current={i + 1 === step ? 'step' : undefined}><b>{i + 1}</b><span>{label}</span></div>
                    {i < 2 && <div className="stp-bar" />}
                  </span>
                ))}
              </div>
            )}

            {step === 1 && (
              <div>
                <div className="fld"><label>{tr('المجال الصوتي الذي يجذبك', 'The voice field that draws you')}</label>
                  <Options<Category> label={tr('المجال الصوتي', 'Voice field')} items={CATEGORIES} value={cat} onChange={setCat} /></div>
                <div className="fld"><label>{tr('مستواك الحالي', 'Your current level')}</label>
                  <Options label={tr('مستواك الحالي', 'Your current level')} row items={LEVELS} value={lvl} onChange={setLvl} /></div>
                <div className="fld"><label>{tr('ما هدفك من التعليق الصوتي؟', 'What do you want from voice-over?')}</label>
                  <Options label={tr('هدفك', 'Your goal')} row items={GOALS} value={goal} onChange={setGoal} /></div>
                <div className="fld"><label>{tr('متى تفكّر في البدء؟', 'When are you thinking of starting?')}</label>
                  <Options label={tr('متى تبدأ', 'When to start')} row items={WHENS} value={when} onChange={setWhen} /></div>
                <button type="button" className="btn btn-gold" style={{ width: '100%' }} onClick={() => goTo(2)}>{tr('جاهز؟ لنسجّل', "Ready? Let's record")} <span className="ar">{arrow}</span></button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="script">
                  <span className="sl">{tr('الجزء الأوّل · الجملة الموحّدة (يقرؤها الجميع)', 'Part one · the standard sentence (everyone reads it)')}</span>
                  {isEn && <span className="sl-note">We train Arabic voices, so the reading scripts are in Arabic. Read them aloud as naturally as you can.</span>}
                  <p dir="rtl" lang="ar" className="script-ar">في الظهيرة، اضطرَّ الصحفيُّ أن يقطع الطريق سيراً؛ سبعةَ عشرَ كيلومتراً بلا توقُّف، ليصل قبل أن تُغلَق البوّابة.</p>
                  <p className="why">{tr(
                    <>يسمع فيها المدرّب نطق <b>ظ / ض / ط</b> و<b>ص / س</b> و<b>القاف</b>، ونَفَسك في جملة طويلة. ولأنّ الجميع يقرؤها، تكون المقارنة منصفة.</>,
                    <>The coach listens for how you pronounce <b lang="ar">ظ / ض / ط</b>, <b lang="ar">ص / س</b> and <b lang="ar">ق</b>, and for your breath across a long sentence. Because everyone reads it, the comparison is fair.</>,
                  )}</p>
                </div>
                <div className="script">
                  <span className="sl">{tr(`الجزء الثاني · نصّ ${catName}`, `Part two · ${catName} script`)}</span>
                  <p dir="rtl" lang="ar" className="script-ar" dangerouslySetInnerHTML={{ __html: script.t }} />
                  <p className="why">{pick(script.w, lang)}</p>
                </div>

                <div className="recbar">
                  <div className="viz"><canvas ref={canvasRef} /><span className="tmr">{mmss(elapsed)} / {mmss(MAX_SEC)}</span></div>
                  <div className="mic-row">
                    <button type="button" className={`micb${recording ? ' rec' : ''}`} aria-label={recording ? tr('إيقاف التسجيل', 'Stop recording') : tr('بدء التسجيل', 'Start recording')}
                      onClick={recording ? stopRecording : startRecording}>
                      {recording ? <Square size={28} fill="currentColor" /> : <Mic size={32} />}
                    </button>
                    <span className="rec-st" role="status" aria-live="polite">{pick(REC_STATUS[recStatus], lang)}</span>
                  </div>
                </div>

                {take && (
                  <div className="prev">
                    <audio controls src={take.url} />
                    <div className="prev-row">
                      <button type="button" className="mini-btn" onClick={startRecording} disabled={recording}>{tr('إعادة التسجيل', 'Record again')}</button>
                      {validTake && (
                        <button type="button" className="mini-btn" style={{ borderColor: 'var(--gold)', color: 'var(--gold-tx)' }} onClick={() => goTo(3)}>{tr('التسجيل جيّد، تابع', 'Sounds good, continue')} {arrow}</button>
                      )}
                    </div>
                  </div>
                )}

                {cards && (
                  <div className="metrics">
                    <div className="metrics-top">
                      <h4><span className="mi"><Activity size={19} /></span> {tr('قياساتك التقنية الفورية', 'Your instant technical measurements')}</h4>
                      <span>{tr('قياس آلي، ليس تقييماً فنّياً', 'Automatic measurement, not an artistic evaluation')}</span>
                    </div>
                    <div className="mgrid">
                      {cards.map((c) => (
                        <div key={c.label.en} className={`m ${c.tone}`}><span className="ml">{pick(c.label, lang)}</span><span className="mv" dir="ltr">{pick(c.value, lang)}</span><span className="md">{pick(c.note, lang)}</span></div>
                      ))}
                    </div>
                    <div className="metrics-foot">{tr(
                      <>قياسات فيزيائية من ملفّك، تُحسب في متصفّحك. أمّا <b>التقييم الفنّي</b> (المخارج والتلوين والملاءمة والتوصية) فيصلك من مدرّب خلال 48 ساعة.</>,
                      <>Physical measurements of your file, calculated in your browser. The <b>artistic evaluation</b> (articulation, colour, fit and recommendation) comes from a coach within 48 hours.</>,
                    )}</div>
                  </div>
                )}
                <div className="nav-row"><button type="button" className="btn btn-ghost back" onClick={() => goTo(1)} disabled={recording}>{tr('رجوع', 'Back')}</button></div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div className="pass">
                  <div><span className="pk">{tr('بطاقة تقييمك', 'Your evaluation card')}</span>
                    <div className="pn">{name.trim().replace(/\s+/g, ' ') || tr('اسمك', 'Your name')}</div>
                    <span className="pc">{tr('المجال:', 'Field:')} {catName}</span></div>
                  <span className="pid">{tr('كودك يظهر بعد الإرسال', 'Your code appears after sending')}</span>
                </div>
                <form className="frm" onSubmit={submit} noValidate>
                  <div><label htmlFor="vt-name">{tr('الاسم الكامل', 'Full name')}</label>
                    <input id="vt-name" type="text" autoComplete="name" enterKeyHint="next" placeholder={tr('اكتب اسمك الكامل', 'Enter your full name')}
                      value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div><label htmlFor="vt-phone">{tr('رقم الواتساب', 'WhatsApp number')}</label>
                    <div className="phone-row">
                      <select aria-label={tr('رمز الدولة', 'Country code')} value={dial} onChange={(e) => setDial(e.target.value)}>
                        {DIAL.map((d) => <option key={d.code} value={d.code}>{isEn ? d.en : d.name} +{d.code}</option>)}
                      </select>
                      <input id="vt-phone" type="tel" inputMode="numeric" autoComplete="tel-national" enterKeyHint="done" dir="ltr"
                        placeholder="791234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--t4)', marginTop: 6 }}>{tr('بدون الصفر الأوّل. على هذا الرقم يصلك تقريرك.', "Without the leading zero. This is where we'll send your report.")}</p>
                  </div>
                  <label className="chk"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>{tr(
                      <>أوافق على معالجة بياناتي وتسجيلي الصوتي لغرض التقييم وإرسال التقرير، وفق <a href="/privacy-policy">سياسة الخصوصية</a>.</>,
                      <>I agree to my details and voice recording being processed to evaluate it and send the report, in line with the <a href="/privacy-policy">Privacy policy</a>.</>,
                    )}</span></label>
                  <div className="priv">{tr(
                    <>يستمع إلى تسجيلك <b style={{ color: 'var(--t2)' }}>مقيّم واحد</b> من فريق التقييم لغرض إعداد تقريرك. لا يُنشر ولا يُستخدم في أيّ مادّة تسويقية دون إذنك الصريح، ويُحفظ لمدّة محدَّدة ثمّ يُحذف. ويمكنك طلب حذفه في أيّ وقت على <b style={{ color: 'var(--gold-tx)' }}>info@kaseet.com</b>.</>,
                    <>Your recording is heard by <b style={{ color: 'var(--t2)' }}>one evaluator</b> from the panel, only to prepare your report. It is never published or used in any marketing without your explicit permission, is kept for a limited time and then deleted. You can ask us to delete it at any time at <b style={{ color: 'var(--gold-tx)' }}>info@kaseet.com</b>.</>,
                  )}</div>
                  {(formErr || upload.state === 'error') && (
                    <div className="err on" role="alert">
                      <b>{formErr ? tr('تحقّق من بياناتك.', 'Please check your details.') : tr('لم يكتمل الإرسال.', "Sending didn't finish.")}</b>{' '}
                      {formErr ? pick(FORM_ERR[formErr], lang) : (upload.state === 'error' ? pick(upload.message, lang) : '')}
                      {!formErr && <>{tr(' ويمكنك دائماً ', ' You can always ')}<a href={waLink()} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-tx)' }}>{tr('مراسلتنا على واتساب', 'message us on WhatsApp')}</a>.</>}
                    </div>
                  )}
                  {sending && (
                    <div className="vt-progress" role="progressbar" aria-valuenow={upload.pct} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${Math.max(4, upload.pct)}%` }} />
                    </div>
                  )}
                  <div className="nav-row">
                    <button type="button" className="btn btn-ghost back" onClick={() => goTo(2)} disabled={sending}>{tr('رجوع', 'Back')}</button>
                    <button type="submit" className="btn btn-gold" disabled={sending}>
                      {sending
                        ? (upload.pct < 100 ? tr(`جارٍ رفع عيّنتك… ${upload.pct}%`, `Uploading your sample… ${upload.pct}%`) : tr('جارٍ الحفظ…', 'Saving…'))
                        : <>{tr('أرسل عيّنتي للتقييم', 'Send my sample for evaluation')} <span className="ar">{arrow}</span></>}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 4 && (
              <div className="succ">
                <div className="succ-ic"><CircleCheck size={34} /></div>
                <h3>{tr('وصلتنا عيّنتك', 'We got your sample')}</h3>
                <p>{tr('يسمعها مقيّم من فريق التقييم ويرسل لك تقريرك على واتساب خلال 48 ساعة. وهذا كود خصمك، احفظه.', "An evaluator from the panel will listen and send your report on WhatsApp within 48 hours. Here's your discount code — keep it safe.")}</p>

                <div className="tok">
                  <span className="tk">{tr('كود خصمك', 'Your discount code')}</span>
                  <div className="tcode" dir="ltr">{code}</div>
                  <p className="tval"><b>{discount}</b> {tr('(حضوري أو أونلاين)', '(in-person or live online)')}</p>
                  <p className="texp">{tr('يتفعّل مع وصول تقريرك ويبقى صالحاً 7 أيام · لاستخدام واحد · غير قابل للتحويل', 'Activates when your report arrives and stays valid for 7 days · single use · non-transferable')}</p>
                  <div className="tok-row">
                    <button type="button" className="mini-btn" onClick={copyCode}>{copied ? <><Check size={14} /> {tr('تمّ النسخ', 'Copied')}</> : <><Copy size={14} /> {tr('نسخ الكود', 'Copy code')}</>}</button>
                    <a className="btn btn-wa" style={{ padding: '11px 20px', fontSize: 14 }} target="_blank" rel="noopener noreferrer"
                      href={waLink(tr(`مرحباً، أرسلت عيّنتي الصوتية. كود خصمي: ${code}`, `Hi, I've sent my voice sample. My discount code: ${code}`))}>
                      <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: WHATSAPP_SVG }} style={{ display: 'contents' }} /> {tr('احتفظ به على واتساب', 'Save it on WhatsApp')}
                    </a>
                  </div>
                </div>

                <div className="deliv">
                  <div className="dl now"><span className="dt">{tr('الآن · على هذه الشاشة', 'Now · on this screen')}</span>
                    <h5>{tr('كودك وقياساتك', 'Your code and measurements')}</h5>
                    <p>{tr('انسخ كودك واحتفظ به. وإن أردت أن تسأل عن شيء قبل أن يجهز التقرير، راسل ياقوت على واتساب.', 'Copy your code and keep it. If you have a question before the report is ready, message Yaqout on WhatsApp.')}</p></div>
                  <div className="dl later"><span className="dt">{tr('خلال 48 ساعة', 'Within 48 hours')}</span>
                    <h5>{tr('تقرير المقيّم وتفعيل الخصم', "The evaluator's report and your discount")}</h5>
                    <p>{tr('خمسة معايير مقيَّمة، وترتيب المجالات الأنسب لصوتك، ونقطة بدايتك. ومع التقرير يتفعّل كودك لمدّة 7 أيام.', 'Five scored criteria, the fields that suit your voice ranked, and your starting point. Your code activates with the report for 7 days.')}</p></div>
                </div>

                <div className="sblock"><h4>{tr('قراءة مبدئية لمجالك', 'A first take on your field')}</h4><p dangerouslySetInnerHTML={{ __html: pick(READS[cat], lang) }} /></div>
                <div className="sblock rec-t"><h4>{tr('أين تستخدم خصمك', 'Where to use your discount')}</h4>
                  <p>{tr(
                    <><b style={{ color: 'var(--t1)' }}>دورة أساسيات التعليق والأداء الصوتي</b>: مخارج الحروف، التنفّس، التلوين، وبناء ملفّك الصوتي، حضورياً في عمّان أو أونلاين مباشرة.</>,
                    <><b style={{ color: 'var(--t1)' }}>Voice-over & Voice performance Basics</b>: articulation, breathing, vocal colour and building your voice portfolio — in person in Amman or live online.</>,
                  )}</p>
                  <p className="meta">{tr('عند الدفع اكتب كودك في خانة «عندك كود خصم؟» فيُخصم 20% من سعر الدورة.', 'At checkout, enter your code in the “Have a discount code?” box and 20% comes off the course price.')}</p></div>

                <div className="succ-cta">
                  <a className="btn btn-gold" href="/courses/voiceover">{tr('اطّلع على الدورة والمواعيد', 'See the course and dates')} <span className="ar">{arrow}</span></a>
                  <a className="btn btn-ghost" href={waLink()} target="_blank" rel="noopener noreferrer">{tr('احكِ مع ياقوت الآن', 'Talk to Yaqout now')}</a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══ PANEL ═══ */}
      <section className="sec sec--panel">
        <Geo index={2} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow"><i /> {tr('لجنة التقييم', 'The evaluation panel')}</span>
            <h2 className="sec-title">{tr(<>مَن <span>يستمع</span> إلى صوتك</>, <>Who <span>listens</span> to your voice</>)}</h2>
            <p className="sec-sub">{tr('لا خوارزمية ولا نظام آلي. عيّنتك يستمع إليها مقيّم متخصّص، ويوقّع تقريرك باسمه.', 'No algorithm, no automated system. A specialist evaluator listens to your sample and signs your report by name.')}</p>
          </div>
          <div className="ev-grid rv">
            {EVALUATORS.map((p) => (
              <article className="evc" key={p.img}>
                <div className="ev-ava"><img src={`/${p.img}`} alt={pick(p.name, lang)} loading="lazy" width={96} height={96} /></div>
                <h3>{pick(p.name, lang)}</h3><p className="ev-role">{pick(p.role, lang)}</p><p className="ev-bio">{pick(p.bio, lang)}</p>
                <span className="ev-judge">{pick(p.judge, lang)}</span>
              </article>
            ))}
          </div>
          <p className="panel-note rv">{tr(
            <>يُقيَّم كلّ تسجيل من <b>مقيّم واحد</b> من هؤلاء بحسب المجال الذي اخترته، ويُوقَّع التقرير باسمه.</>,
            <>Each recording is evaluated by <b>one</b> of these evaluators, matched to the field you chose, and the report is signed in their name.</>,
          )}</p>
        </div>
      </section>

      {/* ═══ PROCESS ═══ */}
      <section className="sec sec--cream">
        <div className="geo geo--half" />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow-ink">{tr('كيف تعمل العملية', 'How it works')}</span>
            <h2 className="sec-title">{tr(<>من التسجيل <span>إلى التقرير</span></>, <>From recording <span>to report</span></>)}</h2>
            <p className="sec-sub">{tr('لا صندوق أسود: هذه كلّ خطوة يمرّ بها تسجيلك، ومن يتولّاها.', 'No black box: here is every step your recording goes through, and who handles it.')}</p>
          </div>
          <div className="proc rv">
            <div className="pc"><span className="pn2">01</span><h4>{tr('تسجّل دقيقة', 'You record a minute')}</h4><p>{tr('جملة موحّدة، ونصّ خاصّ بالمجال الذي اخترته. تُعيد التسجيل كما تريد.', 'A standard sentence plus a script for the field you chose. Re-record as often as you like.')}</p></div>
            <div className="pc"><span className="pn2">02</span><h4>{tr('قياساتك وكودك فوراً', 'Instant measurements and code')}</h4><p>{tr('متصفّحك يقيس نقاء التسجيل والمستوى والتلوين والنفس، ويظهر كود خصمك على الشاشة.', 'Your browser measures clarity, level, pitch range and breath, and your discount code appears on screen.')}</p></div>
            <div className="pc"><span className="pn2">03</span><h4>{tr('مقيّم يستمع', 'An evaluator listens')}</h4><p>{tr('مقيّم واحد بحسب مجالك يسمع عيّنتك ويعبّئ تقريراً من خمسة معايير، ويوقّعه باسمه.', 'One evaluator matched to your field listens, fills in a five-criteria report and signs it.')}</p></div>
            <div className="pc"><span className="pn2">04</span><h4>{tr('تقريرك خلال 48 ساعة', 'Your report within 48 hours')}</h4><p>{tr('ترسله ياقوت على واتساب، ومعه يتفعّل كود الخصم لمدّة 7 أيام.', 'Yaqout sends it on WhatsApp, and your discount code activates for 7 days.')}</p></div>
          </div>
          <div style={{ textAlign: 'center', marginTop: 32 }} className="rv">
            <a className="btn btn-ink" href="#studio">{tr('ابدأ الآن — مجاناً', 'Start now — free')} <span className="ar">{arrow}</span></a>
          </div>
        </div>
      </section>

      {/* ═══ FAQ ═══ */}
      <section className="sec sec--faq">
        <Geo index={3} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow"><i /> {tr('أسئلة متكرّرة', 'FAQ')}</span>
            <h2 className="sec-title">{tr(<>قبل أن <span>تسأل</span></>, <>Before <span>you ask</span></>)}</h2>
          </div>
          <div className="faq rv">
            <details className="q" open><summary>{tr('هل التقييم مجاني فعلاً؟ ولماذا؟', 'Is the evaluation really free? Why?')}</summary>
              <div className="a">{tr('مجاني بالكامل، ولا نطلب بطاقة ولا التزاماً. والسبب مباشر: معظم من يفكّر في التعليق الصوتي لا يعرف إن كان صوته يصلح، فيؤجّل القرار سنوات. نحن نُزيل هذا السؤال أوّلاً، ومن يجد صوته صالحاً يعرف أين يتدرّب.', "Completely free — no card, no commitment. The reason is simple: most people thinking about voice-over don't know whether their voice is right for it, so they put off the decision for years. We answer that question first, and those whose voice fits know where to train.")}</div></details>
            <details className="q"><summary>{tr('ما كود الخصم؟ وكيف أستخدمه؟', 'What is the discount code and how do I use it?')}</summary>
              <div className="a">{tr(
                <>كود باسمك يظهر على الشاشة فور إرسال عيّنتك، ويمنحك <b>خصم 20% على دورة أساسيات التعليق الصوتي</b>، حضورياً أو أونلاين. يتفعّل عند وصول تقريرك ويبقى صالحاً سبعة أيام، لاستخدام واحد، وغير قابل للتحويل. تكتبه في خانة «عندك كود خصم؟» في صفحة الدفع.</>,
                <>A personal code that appears on screen as soon as you send your sample, giving you <b>20% off the Voice-over Basics course</b>, in person or live online. It activates when your report arrives and stays valid for seven days — single use, non-transferable. Enter it in the “Have a discount code?” box at checkout.</>,
              )}</div></details>
            <details className="q"><summary>{tr('لا أملك ميكروفون احترافي، هل يؤثّر ذلك على التقييم؟', "I don't have a professional mic. Will that affect the evaluation?")}</summary>
              <div className="a">{tr('لا. نُقيّم خامة صوتك لا جودة معدّاتك، ومقيّمونا يميّزون بين ضجيج التسجيل وخصائص الصوت. سجّل بهاتفك في غرفة هادئة، وهذا كافٍ.', 'No. We evaluate your voice, not your equipment, and our evaluators can tell recording noise from the qualities of your voice. Record on your phone in a quiet room — that’s enough.')}</div></details>
            <details className="q"><summary>{tr('من يستمع إلى تسجيلي؟ وماذا يحدث له بعد ذلك؟', 'Who listens to my recording, and what happens to it afterwards?')}</summary>
              <div className="a">{tr(
                <>يستمع إليه <b>مقيّم واحد</b> من فريق التقييم لغرض إعداد تقريرك. لا يُنشر ولا يُستخدم في أيّ مادّة تسويقية دون إذنك الصريح، ويُحفظ لمدّة محدَّدة ثمّ يُحذف. ويمكنك طلب حذفه في أيّ وقت على info@kaseet.com.</>,
                <>It is heard by <b>one evaluator</b> from the panel, only to prepare your report. It is never published or used in any marketing without your explicit permission, is kept for a limited time and then deleted. You can ask us to delete it at any time at info@kaseet.com.</>,
              )}</div></details>
            <details className="q"><summary>{tr('ماذا لو كان تقييمي سلبياً؟', 'What if my evaluation is negative?')}</summary>
              <div className="a">{tr('لا يوجد تقييم «سلبي»، بل توجيه. بعض الأصوات تحتاج تأسيساً قبل التدريب، وبعضها يخدم الخطابة أو التقديم التلفزيوني أكثر من التعليق الصوتي، وسنقول لك ذلك صريحاً مع ترشيح المجال الأنسب.', "There's no such thing as a “negative” evaluation — only direction. Some voices need groundwork before training, and some suit public speaking or TV presenting better than voice-over. We'll tell you plainly and recommend the best fit.")}</div></details>
            <details className="q"><summary>{tr('هل يعني اجتياز التقييم قبولاً في برنامج أو فرصة عمل؟', 'Does passing the evaluation mean a place on a programme or a job?')}</summary>
              <div className="a">{tr('لا. التقييم استشاري: يُحدّد نقاط قوّتك والمسار الأنسب لك. والتسجيل في البرامج مفتوح لكلّ من يرغب، والفرص المهنية مرتبطة بإتمام التدريب وبتوفّر مشاريع تناسب صوتك.', 'No. The evaluation is advisory: it identifies your strengths and the best track for you. Enrolment in our programmes is open to anyone, and professional opportunities depend on completing the training and on projects that suit your voice.')}</div></details>
            <details className="q"><summary>{tr('ما هذه «القياسات الفورية»؟ وهل هي التقييم؟', 'What are the “instant measurements”? Are they the evaluation?')}</summary>
              <div className="a">{tr('ليست التقييم. هي قياسات فيزيائية يحسبها متصفّحك من ملفّك: نقاء التسجيل، ومستوى الصوت، ونطاق التلوين بالهرتز، وعدد الوقفات، وأطول جملة متّصلة بلا نفس. مفيدة وصادقة، لكنّها لا تحكم على الأداء. الحكم الفنّي من المقيّم.', "They're not the evaluation. They're physical measurements your browser takes from your file: recording clarity, volume level, pitch range in hertz, number of pauses, and your longest phrase on one breath. Useful and honest, but they don't judge your performance — the artistic judgement comes from the evaluator.")}</div></details>
          </div>
        </div>
      </section>

      {/* ═══ END ═══ */}
      <section className="sec sec--end">
        <div className="wrap">
          <div className="rv">
            <span className="eyebrow"><i /> {tr('دقيقة واحدة', 'One minute')}</span>
            <h2>{tr(<>لا تُؤجّل سؤالاً <span>جوابه دقيقة</span></>, <>Don't put off a question <span>that takes a minute to answer</span></>)}</h2>
            <p>{tr('أكثر من ألفَي صوت مرّوا من هنا. معظمهم كان يؤجّل السؤال سنوات.', "More than two thousand voices have come through here. Most of them had put off the question for years.")}</p>
            <div className="end-row">
              <a className="btn btn-gold" href="#studio">{tr('ابدأ التقييم — مجاناً', 'Start the evaluation — free')} <span className="ar">{arrow}</span></a>
              <a className="btn btn-ghost" href={waLink()} target="_blank" rel="noopener noreferrer">{tr('أو احكِ مع ياقوت', 'Or talk to Yaqout')}</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
