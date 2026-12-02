/**
 * سمّعنا صوتك — free voice evaluation (/voice-test).
 *
 * Flow: pick a field → record 20–90 s (instant in-browser measurements) →
 * name + WhatsApp + consent → upload. The server stores the audio in R2 and
 * returns ONE code: the submission reference and a single-use 20% discount on
 * the Voiceover Basics course, which goes live for 7 days when the report is sent.
 */
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Copy, Check, Activity, ShieldCheck, CircleCheck } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import wajeezLogo from '@assets/optimized/wajeez-logo-160.webp';
import heroImage from '@assets/optimized/voice-hero-1400.webp';
import { SCRIPTS, READS, GEO, WHATSAPP_SVG, type Category } from './voice-test/content';
import { analyzeRecording, type MetricCard } from './voice-test/analysis';
import './voice-test/voice-test.css';

const WA_NUMBER = '962771052222';
const MIN_SEC = 20;
const MAX_SEC = 90;
const DISCOUNT_TEXT = 'خصم 20% على دورة أساسيات التعليق الصوتي';

const CATEGORIES: { k: Category; t: string; s: string }[] = [
  { k: 'ads', t: 'الإعلانات والترويج', s: 'تجاري · راديو · برومو' },
  { k: 'doc', t: 'الوثائقي والسرد', s: 'أفلام · تعليق سردي' },
  { k: 'dub', t: 'الدبلجة وأداء الشخصيات', s: 'دراما · أنيميشن · ألعاب' },
  { k: 'corp', t: 'التسجيلات المؤسسية', s: 'رد آلي · فيديو تعريفي' },
];
const LEVELS = [
  { k: 'l1', t: 'مبتدئ تماماً', s: 'لم أتدرّب ولم أسجّل من قبل' },
  { k: 'l2', t: 'جرّبت بنفسي', s: 'سجّلت محاولات دون تدريب' },
  { k: 'l3', t: 'تدرّبت سابقاً', s: 'لديّ تدريب أو أعمال منشورة' },
];
const GOALS = [
  { k: 'g1', t: 'هواية وتطوير ذات' }, { k: 'g2', t: 'مصدر دخل إضافي' },
  { k: 'g3', t: 'تحويل مهني كامل' }, { k: 'g4', t: 'متطلَّب في عملي الحالي' },
];
const WHENS = [
  { k: 'w1', t: 'في الدفعة القادمة' }, { k: 'w2', t: 'خلال ثلاثة أشهر' }, { k: 'w3', t: 'أستكشف فقط حالياً' },
];
const DIAL: { code: string; name: string }[] = [
  { code: '962', name: 'الأردن' }, { code: '966', name: 'السعودية' }, { code: '971', name: 'الإمارات' },
  { code: '965', name: 'الكويت' }, { code: '974', name: 'قطر' }, { code: '973', name: 'البحرين' },
  { code: '968', name: 'عُمان' }, { code: '20', name: 'مصر' }, { code: '964', name: 'العراق' },
  { code: '970', name: 'فلسطين' }, { code: '961', name: 'لبنان' }, { code: '963', name: 'سوريا' },
  { code: '218', name: 'ليبيا' }, { code: '216', name: 'تونس' }, { code: '213', name: 'الجزائر' },
  { code: '212', name: 'المغرب' }, { code: '249', name: 'السودان' }, { code: '967', name: 'اليمن' },
  { code: '222', name: 'موريتانيا' }, { code: '252', name: 'الصومال' },
];

const waLink = (text?: string) => `https://wa.me/${WA_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const toBase64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

type Upload = { state: 'idle' } | { state: 'sending'; pct: number } | { state: 'error'; message: string };

function Geo({ index }: { index: number }) {
  const g = GEO[index];
  return g ? <div className={g.cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: g.svg }} /> : null;
}

function Options<T extends string>({ items, value, onChange, row, label }: {
  items: { k: T; t: string; s?: string }[]; value: T; onChange: (k: T) => void; row?: boolean; label: string;
}) {
  return (
    <div className={`opts${row ? ' rowb' : ''}`} role="radiogroup" aria-label={label}>
      {items.map((o) => (
        <button key={o.k} type="button" role="radio" aria-checked={value === o.k}
          className={`opt${value === o.k ? ' on' : ''}`} onClick={() => onChange(o.k)}>
          <span className="ot">{o.t}</span>{o.s && <span className="os">{o.s}</span>}
        </button>
      ))}
    </div>
  );
}

export default function VoiceTestPage() {
  usePageMeta({
    title: 'سمّعنا صوتك — تقييم صوتي مجاني',
    description: 'سجّل دقيقة بصوتك، ويرسل لك مدرّب خلال 48 ساعة تقريراً يحدّد المجالات الأنسب لصوتك ومن أين تبدأ، مع خصم 20% على دورة أساسيات التعليق الصوتي.',
  });

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [cat, setCat] = useState<Category>('ads');
  const [lvl, setLvl] = useState('l1');
  const [goal, setGoal] = useState('g1');
  const [when, setWhen] = useState('w1');

  // Recorder
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recStatus, setRecStatus] = useState('اقرأ النصَّين مرّة قبل أن تسجّل. لا نبحث عن أداء مثالي، بل عن خامة صوتك الحقيقية.');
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
  const [formErr, setFormErr] = useState('');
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

  const failStart = (msg: string) => { stopAll(); setRecording(false); setRecStatus(msg); };

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecStatus('هذا المتصفّح لا يدعم التسجيل. جرّب Chrome أو Safari بآخر إصدار، أو أرسل تسجيلك على واتساب.');
      return;
    }
    let stream: MediaStream;
    try {
      // Raw voice for the coach: no echo cancellation / noise suppression / auto gain.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    } catch {
      setRecStatus('لم نستطع الوصول إلى الميكروفون. اسمح للمتصفّح باستخدامه ثمّ أعد المحاولة، أو أرسل تسجيلك على واتساب.');
      return;
    }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
      .find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 });
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      failStart('تعذّر بدء التسجيل على هذا المتصفّح. جرّب Chrome أو Safari بآخر إصدار، أو أرسل تسجيلك على واتساب.');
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
      if (!blob.size) { setRecStatus('لم يصلنا صوت من الميكروفون. تأكّد أنّه غير مكتوم ومسموح للمتصفّح، ثمّ أعِد المحاولة.'); return; }
      const url = URL.createObjectURL(blob);
      if (seconds < MIN_SEC) {
        setTake({ blob, url, seconds: 0 });
        setRecStatus('التسجيل أقصر من عشرين ثانية، وهذا لا يكفي للتقييم. اضغط الميكروفون وأعِد المحاولة.');
        return;
      }
      setTake({ blob, url, seconds });
      setRecStatus('تمّ التسجيل. استمع إليه، وإن لم يعجبك أعِد المحاولة متى شئت.');
      try {
        const a = await analyzeRecording(blob);
        metricsRef.current = a.metrics;
        setCards(a.cards);
      } catch {
        setRecStatus('سُجّل صوتك، لكن تعذّر حساب القياسات الفورية على هذا الجهاز. تابع بلا قلق: المدرّب يسمع التسجيل نفسه.');
      }
    };

    try { rec.start(250); } catch {
      failStart('تعذّر بدء التسجيل على هذا المتصفّح. جرّب Chrome أو Safari بآخر إصدار، أو أرسل تسجيلك على واتساب.');
      return;
    }
    setRecording(true); setElapsed(0);
    setRecStatus('جارٍ التسجيل… اقرأ بطبيعتك (20 ثانية على الأقلّ)');
    // Re-size the canvas once it is laid out, then start drawing.
    requestAnimationFrame(() => { idleWave(); draw(); });
    live.current.tick = window.setInterval(() => {
      const s = Math.floor((Date.now() - (live.current.t0 ?? Date.now())) / 1000);
      setElapsed(s);
      if (s === MIN_SEC) setRecStatus('ممتاز، هذا يكفي للتقييم. أكمل القراءة ثمّ اضغط للإيقاف.');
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
    if (!validTake) { setFormErr('لم يصلنا تسجيل صالح بعد. ارجع إلى خطوة التسجيل وسجّل عشرين ثانية على الأقلّ.'); return; }
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) { setFormErr('اكتب اسمك حتى يصلك التقرير باسمك.'); return; }
    const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
    if (digits.length < 7 || digits.length > 12) { setFormErr('تأكّد من رقم الواتساب: اكتبه بدون الصفر الأوّل، مثل 791234567.'); return; }
    if (!consent) { setFormErr('نحتاج موافقتك على معالجة التسجيل حتى نُقيّمه.'); return; }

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
    const failWith = (message: string) => setUpload({ state: 'error', message });
    xhr.onerror = () => failWith('يبدو أنّ الاتصال انقطع. تأكّد من الإنترنت ثمّ أعد الإرسال.');
    xhr.ontimeout = () => failWith('استغرق الإرسال وقتاً أطول من المعتاد. أعد المحاولة.');
    xhr.onload = () => {
      let body: { ok?: boolean; code?: string; message?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON error page */ }
      if (xhr.status === 201 && body.code) {
        setCode(body.code); setUpload({ state: 'idle' }); goTo(4);
      } else {
        failWith(body.message || 'تعذّر إرسال عيّنتك الآن. جرّب بعد قليل.');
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
  const catName = CATEGORIES.find((c) => c.k === cat)?.t ?? '';

  return (
    <div className="vt" dir="rtl">
      {/* ═══ HERO ═══ */}
      <header className="hero">
        <div className="hero-img"><img src={heroImage} width={1400} height={933} alt="متدرّبة تسجّل داخل غرفة صوتية معالجة في استوديو كاسيت" style={{ transform: 'scaleX(-1)' }} fetchPriority="high" /></div>
        <div className="hero-in">
          <div className="hero-box">
            <span className="eyebrow"><i /> تقييم صوتي مجاني · يسمعه مدرّب لا خوارزمية</span>
            <h1>اخفض صوت العالم... <span>وارفع صوتك</span></h1>
            <p className="hero-lead">
              سجّل دقيقة بصوتك. مدرّب حقيقي يسمعها ويرسل لك خلال <b>48 ساعة</b> أين يلمع صوتك ومن أين تبدأ،
              ومعها <b>قياسات تقنية فورية</b> على الشاشة، و<b>{DISCOUNT_TEXT}</b>.
            </p>
            <div className="hero-cta">
              <a className="btn btn-gold" href="#studio">ابدأ التقييم — مجاناً <span className="ar">←</span></a>
              <a className="btn btn-ghost" href="#what">ماذا في التقرير؟ <span className="ar">←</span></a>
            </div>
            <p className="hero-note">لا بطاقة ولا التزام. صوتك ورقم واتساب فقط.</p>
            <div className="wj-chip">
              <span className="tile"><img src={wajeezLogo} alt="وجيز" width={38} height={38} /></span>
              <span><span className="c1">كاسيت أكاديمي · شريك أكاديمي لتطبيق وجيز</span>
                <span className="c2">شهادة معتمدة لكل خريج</span></span>
            </div>
          </div>
        </div>
      </header>

      {/* ═══ STATS ═══ */}
      <div className="stats"><div className="stats-in">
        <div className="stt"><b>+2,000</b><span>صوت قيّمناه</span></div>
        <div className="stt"><b>5</b><span>معايير في كلّ تقرير</span></div>
        <div className="stt"><b>48</b><span>ساعة لتسليم تقريرك</span></div>
        <div className="stt"><b>4</b><span>مقيّمين في لجنة التقييم</span></div>
      </div></div>

      {/* ═══ WHAT ═══ */}
      <section className="sec sec--what" id="what">
        <Geo index={0} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow-ghost">قبل أن تسجّل</span>
            <h2 className="sec-title">ماذا ستستلم <span>بالتحديد</span>؟</h2>
            <p className="sec-sub">ليس تقييماً عامّاً بعبارات مجاملة، بل قراءة مبنيّة على خمسة معايير يسمعها مدرّب متخصّص.</p>
          </div>
          <div className="crit rv">
            <div className="cr"><div className="n">01</div><h4>سلامة مخارج الحروف</h4><p>وضوح النطق، والحروف التي تحتاج ضبطاً، والإدغام غير المقصود.</p></div>
            <div className="cr"><div className="n">02</div><h4>إدارة النفس والوقفات</h4><p>ثبات النفس، ومواضع الوقف، والقدرة على الجمل الطويلة.</p></div>
            <div className="cr"><div className="n">03</div><h4>مدى صوتك وتلوينه</h4><p>مدى صوتك، وقدرتك على تغيير النبرة عند الطلب لا بالمصادفة.</p></div>
            <div className="cr"><div className="n">04</div><h4>ثبات الإيقاع</h4><p>ثبات السرعة، والرتابة، والإيقاع الطبيعي في القراءة.</p></div>
            <div className="cr"><div className="n">05</div><h4>الملاءمة للمجال</h4><p>مدى مناسبة خامة صوتك للمجال الذي اخترته تحديداً.</p></div>
          </div>
          <div className="what-x rv">
            <div><h4>ترتيب المجالات الأنسب لصوتك</h4>
              <p>من بين الإعلانات، والوثائقي، والدبلجة، والكتب الصوتية، والتسجيلات المؤسسية، مرتَّبة بحسب ما يخدم خامة صوتك فعلاً.</p></div>
            <div><h4>نقطة بدايتك الصحيحة</h4>
              <p>أيّ برنامج يناسبك، ومن أيّ وحدة تبدأ بالضبط، لا توصية عامّة.</p></div>
          </div>
          <div className="honest rv">
            <span className="hi"><ShieldCheck size={22} /></span>
            <p>وإن كان صوتك لا يخدم التعليق الصوتي، سنقول لك ذلك صريحاً، ونرشّح لك المجال الذي يخدمه فعلاً، سواء كان الخطابة أو التقديم التلفزيوني.</p>
          </div>
        </div>
      </section>

      {/* ═══ STUDIO ═══ */}
      <section className="sec sec--studio" id="studio" ref={studioRef}>
        <Geo index={1} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow"><i /> الاستوديو التفاعلي</span>
            <h2 className="sec-title">دقيقة واحدة <span>وتعرف موقعك</span></h2>
            <p className="sec-sub">ثلاث خطوات: تُعرّفنا على هدفك، ثمّ تسجّل، ثمّ تستلم قياساتك وكود خصمك.</p>
          </div>

          <div className="console rv">
            {step < 4 && (
              <div className="steps" aria-label={`الخطوة ${step} من 3`}>
                {(['هدفك', 'التسجيل', 'بياناتك'] as const).map((label, i) => (
                  <span key={label} style={{ display: 'contents' }}>
                    <div className={`stp${i + 1 <= step ? ' on' : ''}`} aria-current={i + 1 === step ? 'step' : undefined}><b>{i + 1}</b><span>{label}</span></div>
                    {i < 2 && <div className="stp-bar" />}
                  </span>
                ))}
              </div>
            )}

            {step === 1 && (
              <div>
                <div className="fld"><label>المجال الصوتي الذي يجذبك</label>
                  <Options<Category> label="المجال الصوتي" items={CATEGORIES} value={cat} onChange={setCat} /></div>
                <div className="fld"><label>مستواك الحالي</label>
                  <Options label="مستواك الحالي" row items={LEVELS} value={lvl} onChange={setLvl} /></div>
                <div className="fld"><label>ما هدفك من التعليق الصوتي؟</label>
                  <Options label="هدفك" row items={GOALS} value={goal} onChange={setGoal} /></div>
                <div className="fld"><label>متى تفكّر في البدء؟</label>
                  <Options label="متى تبدأ" row items={WHENS} value={when} onChange={setWhen} /></div>
                <button type="button" className="btn btn-gold" style={{ width: '100%' }} onClick={() => goTo(2)}>جاهز؟ لنسجّل <span className="ar">←</span></button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="script">
                  <span className="sl">الجزء الأوّل · الجملة الموحّدة (يقرؤها الجميع)</span>
                  <p>في الظهيرة، اضطرَّ الصحفيُّ أن يقطع الطريق سيراً؛ سبعةَ عشرَ كيلومتراً بلا توقُّف، ليصل قبل أن تُغلَق البوّابة.</p>
                  <p className="why">يسمع فيها المدرّب نطق <b>ظ / ض / ط</b> و<b>ص / س</b> و<b>القاف</b>، ونَفَسك في جملة طويلة. ولأنّ الجميع يقرؤها، تكون المقارنة منصفة.</p>
                </div>
                <div className="script">
                  <span className="sl">الجزء الثاني · نصّ {catName}</span>
                  <p dangerouslySetInnerHTML={{ __html: script.t }} />
                  <p className="why" dangerouslySetInnerHTML={{ __html: script.w }} />
                </div>

                <div className="recbar">
                  <div className="viz"><canvas ref={canvasRef} /><span className="tmr">{mmss(elapsed)} / {mmss(MAX_SEC)}</span></div>
                  <div className="mic-row">
                    <button type="button" className={`micb${recording ? ' rec' : ''}`} aria-label={recording ? 'إيقاف التسجيل' : 'بدء التسجيل'}
                      onClick={recording ? stopRecording : startRecording}>
                      {recording ? <Square size={28} fill="currentColor" /> : <Mic size={32} />}
                    </button>
                    <span className="rec-st" role="status" aria-live="polite">{recStatus}</span>
                  </div>
                </div>

                {take && (
                  <div className="prev">
                    <audio controls src={take.url} />
                    <div className="prev-row">
                      <button type="button" className="mini-btn" onClick={startRecording} disabled={recording}>إعادة التسجيل</button>
                      {validTake && (
                        <button type="button" className="mini-btn" style={{ borderColor: 'var(--gold)', color: 'var(--gold)' }} onClick={() => goTo(3)}>التسجيل جيّد، تابع ←</button>
                      )}
                    </div>
                  </div>
                )}

                {cards && (
                  <div className="metrics">
                    <div className="metrics-top">
                      <h4><span className="mi"><Activity size={19} /></span> قياساتك التقنية الفورية</h4>
                      <span>قياس آلي، ليس تقييماً فنّياً</span>
                    </div>
                    <div className="mgrid">
                      {cards.map((c) => (
                        <div key={c.label} className={`m ${c.tone}`}><span className="ml">{c.label}</span><span className="mv">{c.value}</span><span className="md">{c.note}</span></div>
                      ))}
                    </div>
                    <div className="metrics-foot">قياسات فيزيائية من ملفّك، تُحسب في متصفّحك. أمّا <b>التقييم الفنّي</b> (المخارج والتلوين والملاءمة والتوصية) فيصلك من مدرّب خلال 48 ساعة.</div>
                  </div>
                )}
                <div className="nav-row"><button type="button" className="btn btn-ghost back" onClick={() => goTo(1)} disabled={recording}>رجوع</button></div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div className="pass">
                  <div><span className="pk">بطاقة تقييمك</span>
                    <div className="pn">{name.trim().replace(/\s+/g, ' ') || 'اسمك'}</div>
                    <span className="pc">المجال: {catName}</span></div>
                  <span className="pid">كودك يظهر بعد الإرسال</span>
                </div>
                <form className="frm" onSubmit={submit} noValidate>
                  <div><label htmlFor="vt-name">الاسم الكامل</label>
                    <input id="vt-name" type="text" autoComplete="name" enterKeyHint="next" placeholder="اكتب اسمك الكامل"
                      value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div><label htmlFor="vt-phone">رقم الواتساب</label>
                    <div className="phone-row">
                      <select aria-label="رمز الدولة" value={dial} onChange={(e) => setDial(e.target.value)}>
                        {DIAL.map((d) => <option key={d.code} value={d.code}>{d.name} +{d.code}</option>)}
                      </select>
                      <input id="vt-phone" type="tel" inputMode="numeric" autoComplete="tel-national" enterKeyHint="done" dir="ltr"
                        placeholder="791234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--t4)', marginTop: 6 }}>بدون الصفر الأوّل. على هذا الرقم يصلك تقريرك.</p>
                  </div>
                  <label className="chk"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>أوافق على معالجة بياناتي وتسجيلي الصوتي لغرض التقييم وإرسال التقرير، وفق <a href="/privacy-policy">سياسة الخصوصية</a>.</span></label>
                  <div className="priv">يستمع إلى تسجيلك <b style={{ color: 'var(--t2)' }}>مقيّم واحد</b> من فريق التقييم لغرض إعداد تقريرك. لا يُنشر ولا يُستخدم في أيّ مادّة تسويقية دون إذنك الصريح، ويُحفظ لمدّة محدَّدة ثمّ يُحذف. ويمكنك طلب حذفه في أيّ وقت على <b style={{ color: 'var(--gold)' }}>info@kaseet.com</b>.</div>
                  {(formErr || upload.state === 'error') && (
                    <div className="err on" role="alert">
                      <b>{formErr ? 'تحقّق من بياناتك.' : 'لم يكتمل الإرسال.'}</b> {formErr || (upload.state === 'error' ? upload.message : '')}
                      {!formErr && <> ويمكنك دائماً <a href={waLink()} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)' }}>مراسلتنا على واتساب</a>.</>}
                    </div>
                  )}
                  {sending && (
                    <div className="vt-progress" role="progressbar" aria-valuenow={upload.pct} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${Math.max(4, upload.pct)}%` }} />
                    </div>
                  )}
                  <div className="nav-row">
                    <button type="button" className="btn btn-ghost back" onClick={() => goTo(2)} disabled={sending}>رجوع</button>
                    <button type="submit" className="btn btn-gold" disabled={sending}>
                      {sending ? (upload.pct < 100 ? `جارٍ رفع عيّنتك… ${upload.pct}%` : 'جارٍ الحفظ…') : <>أرسل عيّنتي للتقييم <span className="ar">←</span></>}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 4 && (
              <div className="succ">
                <div className="succ-ic"><CircleCheck size={34} /></div>
                <h3>وصلتنا عيّنتك</h3>
                <p>يسمعها مقيّم من فريق التقييم ويرسل لك تقريرك على واتساب خلال 48 ساعة. وهذا كود خصمك، احفظه.</p>

                <div className="tok">
                  <span className="tk">كود خصمك</span>
                  <div className="tcode" dir="ltr">{code}</div>
                  <p className="tval"><b>{DISCOUNT_TEXT}</b> (حضوري أو أونلاين)</p>
                  <p className="texp">يتفعّل مع وصول تقريرك ويبقى صالحاً 7 أيام · لاستخدام واحد · غير قابل للتحويل</p>
                  <div className="tok-row">
                    <button type="button" className="mini-btn" onClick={copyCode}>{copied ? <><Check size={14} /> تمّ النسخ</> : <><Copy size={14} /> نسخ الكود</>}</button>
                    <a className="btn btn-wa" style={{ padding: '11px 20px', fontSize: 14 }} target="_blank" rel="noopener noreferrer"
                      href={waLink(`مرحباً، أرسلت عيّنتي الصوتية. كود خصمي: ${code}`)}>
                      <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: WHATSAPP_SVG }} style={{ display: 'contents' }} /> احتفظ به على واتساب
                    </a>
                  </div>
                </div>

                <div className="deliv">
                  <div className="dl now"><span className="dt">الآن · على هذه الشاشة</span>
                    <h5>كودك وقياساتك</h5>
                    <p>انسخ كودك واحتفظ به. وإن أردت أن تسأل عن شيء قبل أن يجهز التقرير، راسل ياقوت على واتساب.</p></div>
                  <div className="dl later"><span className="dt">خلال 48 ساعة</span>
                    <h5>تقرير المقيّم وتفعيل الخصم</h5>
                    <p>خمسة معايير مقيَّمة، وترتيب المجالات الأنسب لصوتك، ونقطة بدايتك. ومع التقرير يتفعّل كودك لمدّة 7 أيام.</p></div>
                </div>

                <div className="sblock"><h4>قراءة مبدئية لمجالك</h4><p dangerouslySetInnerHTML={{ __html: READS[cat] }} /></div>
                <div className="sblock rec-t"><h4>أين تستخدم خصمك</h4>
                  <p><b style={{ color: 'var(--t1)' }}>دورة أساسيات التعليق والأداء الصوتي</b>: مخارج الحروف، التنفّس، التلوين، وبناء ملفّك الصوتي، حضورياً في عمّان أو أونلاين مباشرة.</p>
                  <p className="meta">عند الدفع اكتب كودك في خانة «عندك كود خصم؟» فيُخصم 20% من سعر الدورة.</p></div>

                <div className="succ-cta">
                  <a className="btn btn-gold" href="/courses/voiceover-basics">اطّلع على الدورة والمواعيد <span className="ar">←</span></a>
                  <a className="btn btn-ghost" href={waLink()} target="_blank" rel="noopener noreferrer">احكِ مع ياقوت الآن</a>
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
            <span className="eyebrow"><i /> لجنة التقييم</span>
            <h2 className="sec-title">مَن <span>يستمع</span> إلى صوتك</h2>
            <p className="sec-sub">لا خوارزمية ولا نظام آلي. عيّنتك يستمع إليها مقيّم متخصّص، ويوقّع تقريرك باسمه.</p>
          </div>
          <div className="ev-grid rv">
            {[
              { img: 'evaluator-omar.jpg', name: 'عمر الدرابكة', role: 'معلّق صوتي محترف ومدرّب أداء', bio: 'مئات الأفلام الوثائقية والإعلانات لكبرى المؤسسات في الخليج · دبلوم إعلام من فلوريدا · 12+ سنة.', judge: 'الأداء والمجالات التجارية' },
              { img: 'evaluator-rana.jpg', name: 'رنا العزام', role: 'إعلامية ومختصّة في التدقيق اللغوي', bio: 'معدّة ومقدّمة برامج فضائية وإذاعية · مدقّقة لغوية في مجمع اللغة العربية · بكالوريوس لغة عربية من اليرموك.', judge: 'سلامة النطق والمخارج' },
              { img: 'evaluator-yasar.jpg', name: 'يسار عبده', role: 'مدرّبة إعلامية وخبيرة تعليق صوتي', bio: 'معتمدة لدى الأمم المتحدة · بكالوريوس اللغة الإنجليزية وعلم الأصوات · 20+ سنة.', judge: 'مدى الصوت وتلوينه' },
              { img: 'evaluator-engineer.jpg', name: 'سامر حواشين', role: 'مهندس الصوت · هندسة الصوت والإنتاج', bio: 'مسؤول الجودة التقنية في استوديو كاسيت · التسجيل والمكساج والماسترنج وتجهيز ملفّات البثّ.', judge: 'الجودة التقنية للتسجيل' },
            ].map((p) => (
              <article className="evc" key={p.name}>
                <div className="ev-ava"><img src={`/${p.img}`} alt={p.name} loading="lazy" width={96} height={96} /></div>
                <h3>{p.name}</h3><p className="ev-role">{p.role}</p><p className="ev-bio">{p.bio}</p>
                <span className="ev-judge">{p.judge}</span>
              </article>
            ))}
          </div>
          <p className="panel-note rv">يُقيَّم كلّ تسجيل من <b>مقيّم واحد</b> من هؤلاء بحسب المجال الذي اخترته، ويُوقَّع التقرير باسمه.</p>
        </div>
      </section>

      {/* ═══ PROCESS ═══ */}
      <section className="sec sec--cream">
        <div className="geo geo--half" />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow-ink">كيف تعمل العملية</span>
            <h2 className="sec-title">من التسجيل <span>إلى التقرير</span></h2>
            <p className="sec-sub">لا صندوق أسود: هذه كلّ خطوة يمرّ بها تسجيلك، ومن يتولّاها.</p>
          </div>
          <div className="proc rv">
            <div className="pc"><span className="pn2">01</span><h4>تسجّل دقيقة</h4><p>جملة موحّدة، ونصّ خاصّ بالمجال الذي اخترته. تُعيد التسجيل كما تريد.</p></div>
            <div className="pc"><span className="pn2">02</span><h4>قياساتك وكودك فوراً</h4><p>متصفّحك يقيس نقاء التسجيل والمستوى والتلوين والنفس، ويظهر كود خصمك على الشاشة.</p></div>
            <div className="pc"><span className="pn2">03</span><h4>مقيّم يستمع</h4><p>مقيّم واحد بحسب مجالك يسمع عيّنتك ويعبّئ تقريراً من خمسة معايير، ويوقّعه باسمه.</p></div>
            <div className="pc"><span className="pn2">04</span><h4>تقريرك خلال 48 ساعة</h4><p>ترسله ياقوت على واتساب، ومعه يتفعّل كود الخصم لمدّة 7 أيام.</p></div>
          </div>
          <div style={{ textAlign: 'center', marginTop: 32 }} className="rv">
            <a className="btn btn-ink" href="#studio">ابدأ الآن — مجاناً <span className="ar">←</span></a>
          </div>
        </div>
      </section>

      {/* ═══ FAQ ═══ */}
      <section className="sec sec--faq">
        <Geo index={3} />
        <div className="wrap">
          <div className="sec-head rv">
            <span className="eyebrow"><i /> أسئلة متكرّرة</span>
            <h2 className="sec-title">قبل أن <span>تسأل</span></h2>
          </div>
          <div className="faq rv">
            <details className="q" open><summary>هل التقييم مجاني فعلاً؟ ولماذا؟</summary>
              <div className="a">مجاني بالكامل، ولا نطلب بطاقة ولا التزاماً. والسبب مباشر: معظم من يفكّر في التعليق الصوتي لا يعرف إن كان صوته يصلح، فيؤجّل القرار سنوات. نحن نُزيل هذا السؤال أوّلاً، ومن يجد صوته صالحاً يعرف أين يتدرّب.</div></details>
            <details className="q"><summary>ما كود الخصم؟ وكيف أستخدمه؟</summary>
              <div className="a">كود باسمك يظهر على الشاشة فور إرسال عيّنتك، ويمنحك <b>خصم 20% على دورة أساسيات التعليق الصوتي</b>، حضورياً أو أونلاين. يتفعّل عند وصول تقريرك ويبقى صالحاً سبعة أيام، لاستخدام واحد، وغير قابل للتحويل. تكتبه في خانة «عندك كود خصم؟» في صفحة الدفع.</div></details>
            <details className="q"><summary>لا أملك ميكروفون احترافي، هل يؤثّر ذلك على التقييم؟</summary>
              <div className="a">لا. نُقيّم خامة صوتك لا جودة معدّاتك، ومقيّمونا يميّزون بين ضجيج التسجيل وخصائص الصوت. سجّل بهاتفك في غرفة هادئة، وهذا كافٍ.</div></details>
            <details className="q"><summary>من يستمع إلى تسجيلي؟ وماذا يحدث له بعد ذلك؟</summary>
              <div className="a">يستمع إليه <b>مقيّم واحد</b> من فريق التقييم لغرض إعداد تقريرك. لا يُنشر ولا يُستخدم في أيّ مادّة تسويقية دون إذنك الصريح، ويُحفظ لمدّة محدَّدة ثمّ يُحذف. ويمكنك طلب حذفه في أيّ وقت على info@kaseet.com.</div></details>
            <details className="q"><summary>ماذا لو كان تقييمي سلبياً؟</summary>
              <div className="a">لا يوجد تقييم «سلبي»، بل توجيه. بعض الأصوات تحتاج تأسيساً قبل التدريب، وبعضها يخدم الخطابة أو التقديم التلفزيوني أكثر من التعليق الصوتي، وسنقول لك ذلك صريحاً مع ترشيح المجال الأنسب.</div></details>
            <details className="q"><summary>هل يعني اجتياز التقييم قبولاً في برنامج أو فرصة عمل؟</summary>
              <div className="a">لا. التقييم استشاري: يُحدّد نقاط قوّتك والمسار الأنسب لك. والتسجيل في البرامج مفتوح لكلّ من يرغب، والفرص المهنية مرتبطة بإتمام التدريب وبتوفّر مشاريع تناسب صوتك.</div></details>
            <details className="q"><summary>ما هذه «القياسات الفورية»؟ وهل هي التقييم؟</summary>
              <div className="a">ليست التقييم. هي قياسات فيزيائية يحسبها متصفّحك من ملفّك: نقاء التسجيل، ومستوى الصوت، ونطاق التلوين بالهرتز، وعدد الوقفات، وأطول جملة متّصلة بلا نفس. مفيدة وصادقة، لكنّها لا تحكم على الأداء. الحكم الفنّي من المقيّم.</div></details>
          </div>
        </div>
      </section>

      {/* ═══ END ═══ */}
      <section className="sec sec--end">
        <div className="wrap">
          <div className="rv">
            <span className="eyebrow"><i /> دقيقة واحدة</span>
            <h2>لا تُؤجّل سؤالاً <span>جوابه دقيقة</span></h2>
            <p>أكثر من ألفَي صوت مرّوا من هنا. معظمهم كان يؤجّل السؤال سنوات.</p>
            <div className="end-row">
              <a className="btn btn-gold" href="#studio">ابدأ التقييم — مجاناً <span className="ar">←</span></a>
              <a className="btn btn-ghost" href={waLink()} target="_blank" rel="noopener noreferrer">أو احكِ مع ياقوت</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
