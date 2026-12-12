/**
 * Student sign-in: email → 6-digit code (sent by email). Split screen with a brand panel.
 * Server: artifacts/api-server/src/routes/student.ts
 */
import { useEffect, useRef, useState } from 'react';
import { Mail, ArrowLeft, ArrowRight, CalendarDays, Wallet, PlayCircle, ShieldCheck, Pencil, RotateCw, AlertCircle, Check, MessageCircle } from 'lucide-react';
import logo from '@assets/optimized/kaseet-logo-160.webp';
import { useLang } from '@/i18n/LanguageContext';
import './student-signin.css';

const API = '/api/student';
const WA_HELP = '962790234483';
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const BARS = [0.5, 0.8, 0.35, 1, 0.6, 0.9, 0.4, 0.75, 0.55, 1, 0.45, 0.85, 0.6, 0.3, 0.9, 0.5, 0.7, 1, 0.4, 0.65, 0.85, 0.5, 0.95, 0.35];

export default function StudentSignIn({ onDone }: { onDone: () => void }) {
  const { tr, isEn, lang } = useLang();
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState(() => { try { return localStorage.getItem('kaseet-student-email') ?? ''; } catch { return ''; } });
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const Fwd = isEn ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  useEffect(() => { if (step === 'code') setTimeout(() => boxes.current[0]?.focus(), 60); }, [step]);

  const post = async (path: string, body: object) => {
    const r = await fetch(`${API}/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, error: j.error as string | undefined };
  };

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const clean = email.trim();
    if (!EMAIL_RE.test(clean)) { setError(tr('أدخل بريداً إلكترونياً صحيحاً.', 'Enter a valid email address.')); return; }
    setBusy(true);
    try {
      const r = await post('request-code', { email: clean, lang });
      if (!r.ok) {
        setError(r.status === 429
          ? tr('طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.', 'Too many requests. Wait a moment and try again.')
          : r.error || tr('حدث خطأ. حاول مرة أخرى.', 'Something went wrong. Try again.'));
        return;
      }
      try { localStorage.setItem('kaseet-student-email', clean); } catch { /* ignore */ }
      setDigits(Array(6).fill('')); setBad(false); setStep('code'); setCooldown(60);
    } catch { setError(tr('تعذّر الاتصال. تحقّق من الإنترنت وحاول مجدداً.', "Couldn't connect. Check your internet and try again.")); }
    finally { setBusy(false); }
  };

  const verify = async (code: string) => {
    setError(null); setBusy(true);
    try {
      const r = await post('verify', { email: email.trim(), code, lang });
      if (!r.ok) {
        setBad(true);
        setError(r.status === 429
          ? tr('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.', 'Too many attempts. Wait a moment and try again.')
          : tr('الرمز غير صحيح أو انتهت صلاحيته.', 'That code is wrong or has expired.'));
        setTimeout(() => { setDigits(Array(6).fill('')); setBad(false); boxes.current[0]?.focus(); }, 450);
        return;
      }
      setStep('done');
      setTimeout(onDone, 700);
    } catch { setError(tr('تعذّر الاتصال. حاول مرة أخرى.', "Couldn't connect. Try again.")); }
    finally { setBusy(false); }
  };

  const setFrom = (start: number, raw: string) => {
    const nums = raw.replace(/\D/g, '');
    if (!nums) return;
    const next = [...digits];
    let i = start;
    for (const n of nums) { if (i > 5) break; next[i++] = n; }
    setDigits(next); setError(null);
    boxes.current[Math.min(i, 5)]?.focus();
    if (next.every(Boolean) && !busy) verify(next.join(''));
  };

  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) { next[i] = ''; setDigits(next); }
      else if (i > 0) { next[i - 1] = ''; setDigits(next); boxes.current[i - 1]?.focus(); }
    } else if (e.key === 'ArrowLeft') { boxes.current[Math.max(0, i - 1)]?.focus(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { boxes.current[Math.min(5, i + 1)]?.focus(); e.preventDefault(); }
    else if (e.key === 'Enter' && digits.every(Boolean)) verify(digits.join(''));
  };

  const waHref = `https://wa.me/${WA_HELP}?text=${encodeURIComponent(isEn
    ? 'Hi, I need help signing in to my Kaseet student page.'
    : 'مرحباً، أحتاج مساعدة في الدخول إلى صفحتي في كاسيت.')}`;

  return (
    <section className="ssi" aria-labelledby="ssi-title">
      {/* ── Brand panel ── */}
      <aside className="ssi-brand">
        <img className="ssi-logo" src={logo} alt={tr('كاسيت أكاديمي', 'Kaseet Academy')} />
        <span className="k-eyebrow ssi-kicker">{tr('منصّة الطالب', 'Student platform')}</span>
        <h2 className="ssi-h">
          {tr(<>كل ما يخصّ دورتك،<br /><em>في مكان واحد.</em></>, <>Everything about your course,<br /><em>in one place.</em></>)}
        </h2>
        <p className="ssi-sub">
          {tr('ادخل بالبريد الذي سجّلت به، وتابع دفعتك ومواعيدك ودفعاتك أولاً بأول.',
              'Sign in with the email you enrolled with to follow your cohort, schedule and payments as they happen.')}
        </p>
        <ul className="ssi-feats">
          <li><span className="ic"><CalendarDays size={18} /></span>
            <div>{tr('مواعيد دفعتك', 'Your cohort schedule')}<small>{tr('البداية، الأيام، الساعة والمكان', 'Start date, days, time and place')}</small></div></li>
          <li><span className="ic"><Wallet size={18} /></span>
            <div>{tr('دفعاتك', 'Your payments')}<small>{tr('المدفوع والمتبقي وكل قسط', 'Paid, remaining and every instalment')}</small></div></li>
          <li><span className="ic"><PlayCircle size={18} /></span>
            <div>{tr('التسجيلات والمواد', 'Recordings & materials')}<small>{tr('جلساتك وملفات الدورة', 'Your sessions and course files')}</small></div>
            <span className="soon">{tr('قريباً', 'Soon')}</span></li>
        </ul>
        <div className="ssi-wave" aria-hidden="true">
          {BARS.map((h, i) => <b key={i} style={{ height: `${h * 100}%`, animationDelay: `${(i % 8) * 0.12}s` }} />)}
        </div>
        <div className="ssi-trust"><ShieldCheck size={15} color="#4DBFAE" />{tr('دخول آمن برمز لمرة واحدة، بدون كلمة سر.', 'Secure one-time code. No password to remember.')}</div>
      </aside>

      {/* ── Form ── */}
      <div className="ssi-form">
        {step === 'done' ? (
          <div className="ssi-done" role="status">
            <span className="tick"><Check size={32} strokeWidth={3} /></span>
            <h1 className="ssi-title" id="ssi-title" style={{ margin: 0 }}>{tr('أهلاً بك!', 'Welcome back!')}</h1>
            <p className="ssi-desc" style={{ margin: 0 }}>{tr('جارٍ فتح صفحتك…', 'Opening your page…')}</p>
          </div>
        ) : (
          <>
            <div className="ssi-steps" aria-hidden="true">
              <span className="on" /><span className={step === 'code' ? 'on' : ''} />
              <em>{step === 'email' ? tr('الخطوة 1 من 2', 'Step 1 of 2') : tr('الخطوة 2 من 2', 'Step 2 of 2')}</em>
            </div>

            {step === 'email' ? (
              <form key="email" className="ssi-step" onSubmit={requestCode} noValidate>
                <h1 className="ssi-title" id="ssi-title">{tr('أهلاً بك في كاسيت', 'Welcome to Kaseet')}</h1>
                <p className="ssi-desc">{tr('أدخل بريدك الإلكتروني وسنرسل لك رمز دخول من 6 أرقام.', "Enter your email and we'll send you a 6-digit sign-in code.")}</p>
                <div className="ssi-field">
                  <label htmlFor="ssi-email">{tr('البريد الإلكتروني', 'Email address')}</label>
                  <input id="ssi-email" className="ssi-input" type="email" inputMode="email" autoComplete="email" dir="ltr"
                    value={email} onChange={e => { setEmail(e.target.value); setError(null); }}
                    placeholder="name@example.com" autoFocus aria-invalid={!!error} aria-describedby={error ? 'ssi-err' : undefined} />
                  <Mail className="ico" size={18} />
                </div>
                {error && <p id="ssi-err" role="alert" className="ssi-err"><AlertCircle size={16} />{error}</p>}
                <button type="submit" className="ssi-btn" disabled={busy}>
                  {busy ? <span className="ssi-spin" /> : <>{tr('أرسل رمز الدخول', 'Send sign-in code')}<Fwd className="arrow" size={18} /></>}
                </button>
              </form>
            ) : (
              <div key="code" className="ssi-step">
                <h1 className="ssi-title" id="ssi-title">{tr('تحقّق من بريدك', 'Check your inbox')}</h1>
                <p className="ssi-desc">
                  {tr('أرسلنا رمزاً من 6 أرقام إلى', 'We sent a 6-digit code to')}{' '}
                  <b dir="ltr">{email.trim()}</b>{' '}
                  {tr('إذا كان مسجّلاً في إحدى دوراتنا. تفقّد البريد غير المرغوب أيضاً.', 'if it belongs to one of our students. Check spam too.')}
                </p>
                <div className={`ssi-otp${bad ? ' bad' : ''}`} role="group" aria-label={tr('رمز الدخول', 'Sign-in code')}>
                  {digits.map((d, i) => (
                    <input key={i} ref={el => { boxes.current[i] = el; }}
                      className={d ? 'filled' : ''} value={d} inputMode="numeric" maxLength={6}
                      autoComplete={i === 0 ? 'one-time-code' : 'off'}
                      aria-label={tr(`الرقم ${i + 1}`, `Digit ${i + 1}`)}
                      onChange={e => { const v = e.target.value; setFrom(i, d && v.length === 2 ? (v[0] === d ? v[1] : v[0]) : v); }}
                      onKeyDown={e => onKey(i, e)}
                      onPaste={e => { e.preventDefault(); setFrom(0, e.clipboardData.getData('text')); }}
                      onFocus={e => e.currentTarget.select()}
                      disabled={busy} />
                  ))}
                </div>
                {error && <p role="alert" className="ssi-err"><AlertCircle size={16} />{error}</p>}
                <button type="button" className="ssi-btn" disabled={busy || !digits.every(Boolean)} onClick={() => verify(digits.join(''))}>
                  {busy ? <span className="ssi-spin" /> : <>{tr('دخول', 'Sign in')}<Fwd className="arrow" size={18} /></>}
                </button>
                <div className="ssi-row">
                  <button type="button" className="ssi-link" onClick={() => { setStep('email'); setError(null); }}>
                    <Pencil size={14} />{tr('تغيير البريد', 'Change email')}
                  </button>
                  <button type="button" className="ssi-link" disabled={cooldown > 0 || busy} onClick={() => requestCode()}>
                    <RotateCw size={14} />
                    {cooldown > 0 ? tr(`إعادة الإرسال خلال ${cooldown} ث`, `Resend in ${cooldown}s`) : tr('أعد إرسال الرمز', 'Resend code')}
                  </button>
                </div>
              </div>
            )}

            <div className="ssi-help">
              <MessageCircle size={18} color="#25D366" style={{ flexShrink: 0 }} />
              <span>
                {tr('سجّلت ببريد مختلف أو لم يصلك الرمز؟', 'Enrolled with another email, or no code?')}{' '}
                <a href={waHref} target="_blank" rel="noopener noreferrer">{tr('نساعدك على واتساب', 'We can help on WhatsApp')}</a>
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
