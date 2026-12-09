/**
 * Building blocks shared by the application pages (/apply/voice-talent, /apply/trainer).
 */
import { useState } from 'react';
import { Link } from 'wouter';
import { AlertCircle, Check, CheckCircle2, MessageCircle, ArrowLeft, ArrowRight, Home } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import './apply.css';

export const WA_NUMBER = '962771052222';
export type Opt = { value: string; en: string };
export const optLabel = (o: Opt, isEn: boolean) => (isEn ? o.en : o.value);

export function useFwd() {
  const { isEn } = useLang();
  return isEn ? ArrowRight : ArrowLeft;
}

export function Hero(props: {
  crumb: string; kicker: string; title: React.ReactNode; lead: string;
  photo: string; photoAlt: string; photoTag: string; capIcon: React.ReactNode; capTitle: string; capSub: string;
  facts: { b: string; s: string }[];
}) {
  const { tr } = useLang();
  const { isLight } = useTheme();
  const Fwd = useFwd();
  return (
    <header className="ap-hero">
      <div className="ap-wrap ap-hero-grid">
        <div className="ap-hero-text">
          <div className="ap-crumb">
            <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: props.crumb }]} theme={isLight ? 'light' : 'dark'} />
          </div>
          <span className="ap-kicker"><i />{props.kicker}</span>
          <h1 className="ap-h1">{props.title}</h1>
          <p className="ap-lead">{props.lead}</p>
          <div className="ap-hero-cta">
            <a className="ap-btn" href="#apply-form">{tr('ابدأ التقديم', 'Start your application')}<Fwd size={18} /></a>
            <a className="ap-btn ghost" href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} />{tr('اسألنا أولاً', 'Ask us first')}
            </a>
          </div>
          <div className="ap-facts">
            {props.facts.map(f => <div className="ap-fact" key={f.s}><b>{f.b}</b><span>{f.s}</span></div>)}
          </div>
        </div>
        <figure className="ap-photo">
          <img src={props.photo} alt={props.photoAlt} fetchPriority="high" />
          <span className="ap-photo-tag">{props.photoTag}</span>
          <figcaption className="ap-photo-cap">
            <span className="ic">{props.capIcon}</span>
            <span><b>{props.capTitle}</b><small>{props.capSub}</small></span>
          </figcaption>
        </figure>
      </div>
    </header>
  );
}

export function Cards({ title, sub, items }: { title: string; sub: string; items: { icon: React.ReactNode; h: string; p: string }[] }) {
  return (
    <section className="ap-sec">
      <div className="ap-wrap">
        <h2 className="ap-sec-h">{title}</h2>
        <p className="ap-sec-sub">{sub}</p>
        <div className="ap-cards">
          {items.map(c => <div className="ap-card" key={c.h}><span className="ic">{c.icon}</span><h3>{c.h}</h3><p>{c.p}</p></div>)}
        </div>
      </div>
    </section>
  );
}

export function Steps({ title, items }: { title: string; items: { h: string; p: string }[] }) {
  const { isEn } = useLang();
  return (
    <section className="ap-sec" style={{ paddingTop: 0 }}>
      <div className="ap-wrap">
        <h2 className="ap-sec-h" style={{ marginBottom: 22 }}>{title}</h2>
        <ol className="ap-steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {items.map((s, i) => (
            <li className="ap-step" key={s.h}><span className="n">{isEn ? i + 1 : '١٢٣٤'[i]}</span><h3>{s.h}</h3><p>{s.p}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Group({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  const { isEn } = useLang();
  return (
    <div className="ap-group" role="group" aria-labelledby={`ap-g${n}`}>
      <div className="ap-group-h">
        <span className="n" aria-hidden>{isEn ? n : '١٢٣٤٥'[n - 1]}</span>
        <span><h3 id={`ap-g${n}`}>{title}</h3>{sub && <small>{sub}</small>}</span>
      </div>
      {children}
    </div>
  );
}

export function Field({ id, label, required, hint, error, children }: {
  id?: string; label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="ap-f">
      <label className="l" htmlFor={id}>{label}{required && <span className="req" aria-hidden>*</span>}</label>
      {children}
      {error ? <p className="ap-err" role="alert">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/** Multi-select (array) or single-select (string) chip group. */
export function Chips({ options, value, onChange, multi, label, invalid }: {
  options: Opt[]; value: string[] | string; onChange: (v: any) => void; multi?: boolean; label: string; invalid?: boolean;
}) {
  const { isEn } = useLang();
  const isOn = (v: string) => (multi ? (value as string[]).includes(v) : value === v);
  const click = (v: string) => {
    if (!multi) return onChange(v);
    // Updater form, so two quick clicks before a re-render both count.
    onChange((arr: string[]) => (arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]));
  };
  return (
    <div className={`ap-chips${invalid ? ' bad' : ''}`} role={multi ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" className="ap-chip"
          {...(multi ? { 'aria-pressed': isOn(o.value) } : { role: 'radio', 'aria-checked': isOn(o.value) })}
          onClick={() => click(o.value)}>
          {isOn(o.value) && <Check size={15} strokeWidth={3} />}{optLabel(o, isEn)}
        </button>
      ))}
    </div>
  );
}

export function Aside({ title, tips }: { title: string; tips: string[] }) {
  const { tr } = useLang();
  return (
    <aside className="ap-aside">
      <div className="box">
        <h4>{title}</h4>
        <ul>{tips.map(t => <li key={t}><CheckCircle2 size={16} />{t}</li>)}</ul>
      </div>
      <div className="box">
        <a className="ap-wa" href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer">
          <span className="ic"><MessageCircle size={19} /></span>
          <span>{tr('عندك سؤال قبل التقديم؟', 'A question before applying?')}<small>{tr('راسلنا على واتساب: ‎+962 77 105 2222', 'WhatsApp us: +962 77 105 2222')}</small></span>
        </a>
      </div>
    </aside>
  );
}

export function SubmitBar({ busy, error, label, consent, setConsent }: {
  busy: boolean; error: string | null; label: string; consent: boolean; setConsent: (v: boolean) => void;
}) {
  const { tr } = useLang();
  const Fwd = useFwd();
  return (
    <>
      <label className="ap-consent">
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
        <span>{tr('أوافق على أن تتواصل معي كاسيت بخصوص هذا الطلب، وأن تُحفظ بياناتي لهذا الغرض فقط وفق ',
                 'I agree that Kaseet may contact me about this application and keep my details for this purpose only, under the ')}
          <Link href="/privacy-policy" style={{ color: 'var(--k-gold-text)', fontWeight: 700 }}>{tr('سياسة الخصوصية', 'privacy policy')}</Link>.
        </span>
      </label>
      {error && <p className="ap-alert" role="alert"><AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />{error}</p>}
      <button type="submit" className="ap-btn ap-submit" disabled={busy || !consent}>
        {busy ? <span className="ap-spin" /> : <>{label}<Fwd size={18} /></>}
      </button>
    </>
  );
}

export function Done({ title, text }: { title: string; text: string }) {
  const { tr } = useLang();
  return (
    <div className="ap-done" role="status">
      <span className="tick"><Check size={38} strokeWidth={3} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="ap-hero-cta">
        <Link className="ap-btn" href="/"><Home size={17} />{tr('العودة للرئيسية', 'Back to home')}</Link>
        <a className="ap-btn ghost" href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />{tr('تواصل معنا', 'Contact us')}</a>
      </div>
    </div>
  );
}

/** POST the form; returns a user-facing error message or null on success. */
export async function postApplication(url: string, body: object, isEn: boolean): Promise<string | null> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, lang: isEn ? 'en' : 'ar' }) });
    if (r.ok) return null;
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) return isEn ? 'You have sent several applications in a short time. Please try again in an hour.' : 'أرسلت عدة طلبات خلال وقت قصير. حاول مرة أخرى بعد ساعة.';
    return j.error || (isEn ? "We couldn't send your application. Please try again." : 'تعذّر إرسال الطلب. حاول مرة أخرى.');
  } catch {
    return isEn ? "Couldn't connect. Check your internet and try again." : 'تعذّر الاتصال. تحقّق من الإنترنت وحاول مجدداً.';
  }
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const URL_RE = /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}/i;

/** Small form-state helper with per-field errors. */
export function useForm<T extends Record<string, any>>(initial: T) {
  const [v, setV] = useState<T>(initial);
  const [errs, setErrs] = useState<Partial<Record<keyof T, string>>>({});
  const set = <K extends keyof T>(k: K, val: T[K] | ((prev: T[K]) => T[K])) => {
    setV(p => ({ ...p, [k]: typeof val === 'function' ? (val as (x: T[K]) => T[K])(p[k]) : val }));
    if (errs[k]) setErrs(e => ({ ...e, [k]: undefined }));
  };
  return { v, set, errs, setErrs };
}

/** Scroll to and focus the first invalid field. */
export function focusFirstError(ids: string[]) {
  const el = ids.map(id => document.getElementById(id)).find(Boolean);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const focusable = el.matches('input,textarea,select,button') ? el : el.querySelector<HTMLElement>('input,textarea,select,button');
  setTimeout(() => focusable?.focus({ preventScroll: true }), 350);
}
