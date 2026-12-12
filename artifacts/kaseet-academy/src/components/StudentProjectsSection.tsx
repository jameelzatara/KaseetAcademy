import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import type { Voice } from '@workspace/api-client-react';
import { jsonFetch, mediaUrl } from '@/pages/voice-bank/shared';
import './StudentProjectsSection.css';
import previews from '@/data/home-audio-previews.json';
import { useLang } from '@/i18n/LanguageContext';

const PHONE = '962790234483';
const WA_COURSE = `https://wa.me/${PHONE}?text=${encodeURIComponent('مرحباً، أرغب بالتسجيل في دورة التعليق الصوتي.')}`;
const WA_COURSE_EN = `https://wa.me/${PHONE}?text=${encodeURIComponent("Hello, I'd like to enrol in the voice-over course.")}`;
const MEDIA_EVENT = 'kaseet:media-play';
const PALS = [['#FFC107', '#E0A42A', '#8FB0DC'], ['#FFD54F', '#C9962B', '#5E80B3'], ['#FFC107', '#B8862E', '#7C9CCB'], ['#FFE08A', '#E5A823', '#4F6E9E']];
const ARTS = ['linear-gradient(160deg,#22303B 0%,#1A2630 70%)', 'linear-gradient(200deg,#1F2D37 0%,#18232C 75%)', 'linear-gradient(170deg,#23323C 0%,#1B2731 70%)', 'linear-gradient(140deg,#20303A 0%,#17222B 75%)'];

type Grad = Voice & { title?: string; course?: string; homeOrder?: number };
type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; voices: Grad[] };

const fmt = (s: number) => { const t = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const hx = (s: string) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hx(a), B = hx(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; };
const seedOf = (v: Grad) => (v.id % 11) + 3;
const tracksOf = (v: Grad) => [...(v.samples || [])].filter((s) => s.audioUrl).sort((a, b) => a.sortOrder - b.sortOrder).map(s => {
  const preview = (previews as Record<string, { url: string; duration: number }>)[s.audioUrl];
  return preview ? { ...s, audioUrl: preview.url, duration: preview.duration } : s;
});

function useHomeVoices() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const ctrl = useRef<AbortController | null>(null);
  const last = useRef(0);
  const fetchNow = useCallback((silent: boolean) => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c; last.current = Date.now();
    if (!silent) setLoad({ state: 'loading' });
    jsonFetch<{ voices: Grad[] }>('/api/voices/home', { signal: c.signal })
      .then((r) => { if (!c.signal.aborted) setLoad({ state: 'ready', voices: (r?.voices || []).filter((v) => tracksOf(v).length).slice(0, 4) }); })
      .catch(() => { if (!c.signal.aborted) setLoad((p) => (silent && p.state === 'ready' ? p : { state: 'error' })); });
  }, []);
  useEffect(() => {
    fetchNow(false);
    const onFocus = () => { if (document.visibilityState === 'visible' && Date.now() - last.current > 60000) fetchNow(true); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { ctrl.current?.abort(); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [fetchNow]);
  return { load, retry: () => fetchNow(false) };
}

export default function StudentProjectsSection() {
  const { load, retry } = useHomeVoices();
  // `tr` is already the track index below, so the translator is called `say` here.
  const { tr: say, isEn, dir, lang } = useLang();
  const voices = load.state === 'ready' ? load.voices : [];
  const secRef = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [w, setW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1200));
  const [curId, setCurId] = useState<number | null>(null);
  const [tr, setTr] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [sec, setSec] = useState(0);
  const [loadedDur, setLoadedDur] = useState<Record<string, number>>({});
  const [mediaError, setMediaError] = useState<'' | 'play' | 'load'>('');
  const counted = useRef<Set<number>>(new Set());
  const hashScrolled = useRef(false);

  // The section is lazy-loaded, so the browser's initial hash jump precedes it.
  useEffect(() => {
    if (hashScrolled.current || load.state !== 'ready' ||
        !['#graduation-projects', '#student-projects'].includes(window.location.hash)) return;
    const frame = requestAnimationFrame(() => {
      hashScrolled.current = true;
      secRef.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [load.state]);

  const cur = Math.max(0, voices.findIndex((v) => v.id === curId));
  const curVoice = voices[cur];
  const tracks = curVoice ? tracksOf(curVoice) : [];
  const track = tracks[Math.min(tr, tracks.length - 1)];
  const src = track ? mediaUrl(track.audioUrl) : '';
  const row = w >= 760;
  const sourceRef = useRef(src);
  sourceRef.current = src;
  const release = useCallback(() => {
    const a = audioRef.current;
    wantPlay.current = false;
    if (a) { a.pause(); a.removeAttribute('src'); a.load(); }
    setPlaying(false); setBuffering(false); setSec(0);
  }, []);

  useEffect(() => { const r = () => setW(window.innerWidth); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);

  // page-global single audio
  useEffect(() => {
    const onOther = (e: Event) => { const t = e.target; if (t instanceof HTMLMediaElement && t !== audioRef.current) release(); };
    const onCustom = (e: Event) => { if ((e as CustomEvent).detail !== audioRef.current) release(); };
    document.addEventListener('play', onOther, true);
    window.addEventListener(MEDIA_EVENT, onCustom);
    return () => { document.removeEventListener('play', onOther, true); window.removeEventListener(MEDIA_EVENT, onCustom); };
  }, []);

  // pause when leaving viewport
  useEffect(() => {
    const el = secRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting || e.intersectionRatio < 0.15) release(); }, { threshold: [0, 0.15] });
    io.observe(el);
    return () => io.disconnect();
  }, [load.state]);

  useEffect(() => {
    const a = audioRef.current;
    const hide = () => { if (document.hidden) release(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      if (a) { a.pause(); a.removeAttribute('src'); a.load(); }
    };
  }, [release]);

  const startPlayback = useCallback(() => {
    const a = audioRef.current; if (!a || !sourceRef.current) return;
    if (a.getAttribute('src') !== sourceRef.current) {
      a.pause(); a.removeAttribute('src'); a.load();
      a.src = sourceRef.current;
    }
    document.querySelectorAll('audio,video').forEach((m) => {
      if (m !== a) { const media = m as HTMLMediaElement; media.pause(); media.removeAttribute('src'); media.load(); }
    });
    window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: a }));
    setMediaError(''); setBuffering(true);
    a.play().catch((e: DOMException) => { if (e.name === 'AbortError') return; setBuffering(false); setPlaying(false); setMediaError('play'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // wanted-play intent survives src changes
  const wantPlay = useRef(false);
  useEffect(() => { if (wantPlay.current) startPlayback(); }, [src, startPlayback]);

  const go = (id: number, k: number, manual: boolean) => {
    if (manual) counted.current = new Set();
    wantPlay.current = true;
    setSec(0);
    if (id === curVoice?.id && k === tr) { startPlayback(); return; }
    setCurId(id); setTr(k);
  };
  const pickTab = (id: number) => {
    if (id === curVoice?.id) return;
    release();
    setPlaying(false); setBuffering(false); setSec(0); setMediaError('');
    setCurId(id); setTr(0);
  };
  const toggle = (id: number) => {
    if (id === curVoice?.id && (playing || buffering)) { wantPlay.current = false; audioRef.current?.pause(); return; }
    if (id === curVoice?.id && src) { counted.current = new Set(); wantPlay.current = true; startPlayback(); return; }
    go(id, 0, true);
  };
  const onEnded = () => {
    if (tr + 1 < tracks.length) { go(curVoice.id, tr + 1, false); return; }
    if (cur + 1 < voices.length) { go(voices[cur + 1].id, 0, false); return; }
    wantPlay.current = false; setPlaying(false); setSec(0); setCurId(voices[0]?.id ?? null); setTr(0);
  };
  const onPlaying = () => {
    setPlaying(true); setBuffering(false);
    const id = curVoice?.id;
    if (id != null && !counted.current.has(id)) {
      counted.current.add(id);
      jsonFetch(`/api/voices/${id}/play`, { method: 'POST' }).catch(() => {});
    }
  };

  const durKey = track ? `${track.id}` : '';
  const dur = (track && (loadedDur[durKey] || track.duration)) || 0;

  const p = dur ? Math.min(1, sec / dur) : 0;
  const seek = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const a = audioRef.current; if (!a || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    // The bar fills from the reading start: right in Arabic, left in English.
    const frac = Math.min(1, Math.max(0, (dir === 'rtl' ? r.right - e.clientX : e.clientX - r.left) / r.width));
    if (a.readyState >= 1) { a.currentTime = frac * (a.duration || dur); setSec(a.currentTime); }
  };

  const curName = curVoice?.name || '';
  const waVoice = `https://wa.me/${PHONE}?text=${encodeURIComponent(say(`مرحباً، أرغب بطلب صوت ${curName} لمشروعي.`, `Hello, I'd like to book ${curName}'s voice for my project.`))}`;
  const arrow = isEn ? '→' : '←';

  const cards = useMemo(() => voices.map((v, i) => {
    const on = i === cur; const open = on || !row;
    const pal = PALS[i % 4]; const seed = seedOf(v);
    const size = open ? (row ? 220 : 180) : 120; const NB = open ? 40 : 28; const maxH = size * 0.26;
    const ring = Array.from({ length: NB }, (_, j) => {
      const t = j / NB;
      const z = Math.abs(Math.sin(j * 0.55 + seed * 1.7) * 0.55 + Math.sin(j * 0.19 + seed * 0.9) * 0.45);
      const ct = t < 0.5 ? t * 2 : (1 - t) * 2;
      const c = ct < 0.5 ? mix(pal[0], pal[1], ct * 2) : mix(pal[1], pal[2], (ct - 0.5) * 2);
      return { a: t * 360, h: Math.round(maxH * (0.22 + z * 0.78)), c, t };
    });
    return { v, i, on, open, pal, size, ring };
  }), [voices, cur, row]);

  return (
    <section ref={secRef} id="graduation-projects" className="ksg" dir={dir} lang={lang} aria-labelledby="ksg-title" data-testid="section-student-projects">
      <div aria-hidden="true" className="ksg-bg">
        <div className="ksg-glow-y" /><div className="ksg-glow-b" />
        <div className="ksg-c ksg-c1" /><div className="ksg-c ksg-c2" /><div className="ksg-c ksg-c3" />
      </div>
      <audio ref={audioRef} preload="none"
        onPlaying={onPlaying} onPause={() => { setPlaying(false); setBuffering(false); }}
        onWaiting={() => setBuffering(true)} onEnded={onEnded}
        onTimeUpdate={(e) => setSec(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0 && durKey) setLoadedDur((m) => ({ ...m, [durKey]: d })); }}
        onError={() => { if (!src) return; wantPlay.current = false; setPlaying(false); setBuffering(false); setMediaError('load'); }} />
      <div className="ksg-wrap">
        <div className="ksg-head">
          <span className="ksg-eyebrow"><span />{say('من مقاعد الدورة… إلى الميكروفون', 'From the classroom… to the microphone')}</span>
          <h2 id="ksg-title">{say(<>هذه أصواتهم <span>بعد</span> كاسيت</>, <>This is how they sound <span>after</span> Kaseet</>)}</h2>
          <p>{say('كانوا يتردّدون أمام الميكروفون. اختر اسماً واسمع صوته اليوم.', 'They used to freeze in front of the microphone. Pick a name and hear them today.')}</p>
        </div>

        {load.state === 'loading' && (
          <div className={`ksg-row${row ? '' : ' ksg-row--m'}`} data-testid="status-grads-loading">
            {(row ? [0, 1, 2, 3] : [0]).map((k) => <div key={k} className="ksg-card ksg-skel" style={{ flex: row ? (k === 0 ? '4 1 0' : '1 1 0') : '1 1 100%' }} />)}
          </div>
        )}
        {load.state === 'error' && (
          <div className="ksg-state" role="alert" data-testid="status-grads-error">{say('تعذّر تحميل أصوات الخرّيجين.', "Couldn't load the graduates' voices.")} <button type="button" onClick={retry} data-testid="button-grads-retry">{say('إعادة المحاولة', 'Try again')}</button></div>
        )}
        {load.state === 'ready' && voices.length === 0 && (
          <div className="ksg-state" data-testid="status-grads-empty">{say('ستظهر أصوات الخرّيجين هنا قريباً.', "Graduates' voices will appear here soon.")} <a href="/voices">{say('تصفّح بنك الأصوات', 'Browse the voice bank')}</a></div>
        )}

        {voices.length > 0 && !row && (
          <div className="ksg-tabs" role="tablist" aria-label={say('الخرّيجون', 'Graduates')}>
            {voices.map((v, i) => (
              <button key={v.id} type="button" role="tab" aria-selected={i === cur} className={i === cur ? 'on' : ''}
                onClick={() => pickTab(v.id)} data-testid={`tab-grad-${v.id}`}>{(v.name || '').trim().split(/\s+/)[0]}</button>
            ))}
          </div>
        )}
        {voices.length > 0 && (
          <div className={`ksg-row${row ? '' : ' ksg-row--m'}`}>
            {cards.filter((c) => row || c.on).map(({ v, i, on, open, pal, size, ring }) => {
              const vt = tracksOf(v); const ti = on ? Math.min(tr, vt.length - 1) : 0; const t0 = vt[ti];
              const isPlaying = on && (playing || buffering);
              const d = on ? dur : (t0 ? loadedDur[`${t0.id}`] || t0.duration : 0);
              const pp = on ? p : 0;
              const shade = open ? 'linear-gradient(180deg,rgba(24,35,44,.2) 0%,rgba(24,35,44,0) 25%,rgba(24,35,44,.55) 50%,rgba(24,35,44,.96) 68%)' : 'linear-gradient(180deg,rgba(24,35,44,.15) 0%,rgba(24,35,44,0) 40%,rgba(24,35,44,.85) 100%)';
              return (
                <div key={v.id} className="ksg-card" data-testid={`card-grad-${v.id}`}
                  onClick={() => { if (!on) go(v.id, 0, true); }}
                  style={{ flex: row ? (on ? '4 1 0' : '1 1 0') : '1 1 100%', borderColor: on ? 'rgba(255,193,7,.55)' : 'rgb(var(--k-w) / .08)', boxShadow: on ? '0 24px 50px rgba(0,0,0,.35)' : 'none' }}>
                  <div className="ksg-art" style={{ background: ARTS[i % 4] }}>
                    <div className="ksg-wave" style={{ top: open ? '28%' : '42%', width: size, height: size }}>
                      <div className="ksg-halo" style={{ background: `conic-gradient(from 0deg,${pal[0]},${pal[1]},${pal[2]},${pal[1]},${pal[0]})`, opacity: on ? 0.28 : 0.14 }} />
                      {ring.map((r, j) => (
                        <span key={j}
                          style={{ width: open ? 6 : 4, marginLeft: open ? -3 : -2, height: r.h, background: r.c, opacity: on ? (r.t < pp ? 1 : 0.5) : 0.8, transform: `rotate(${r.a}deg) translateY(-${Math.round(size * 0.22)}px)` }} />
                      ))}
                      <div className="ksg-core" style={{ width: Math.round(size * 0.3), height: Math.round(size * 0.3), background: `radial-gradient(circle at 35% 30%,${pal[0]},${pal[1]} 60%,${pal[2]})` }} />
                    </div>
                  </div>
                  <div className="ksg-shade" style={{ background: shade }} />
                  <div className="ksg-ring" style={{ boxShadow: `inset 0 0 0 ${on && playing ? 2 : 0}px #FFC107` }} />

                  {!open && (
                    <div className="ksg-mini">
                      <span className="ksg-mini-play"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z" /></svg></span>
                      <div>
                        <div className="ksg-mini-name" data-testid={`text-grad-name-${v.id}`}>{v.name}</div>
                        <div className="ksg-mini-title">{v.title}</div>
                      </div>
                    </div>
                  )}

                  {open && (
                    <>
                      <div className="ksg-top"><span>{say('مشروع تخرّج', 'Graduation project')}</span></div>
                      <div className="ksg-body">
                        <div className="ksg-course">{v.course}</div>
                        <div className="ksg-name" data-testid={`text-grad-name-${v.id}`}>{v.name}</div>
                        <div className="ksg-title">{v.title}</div>
                        <div className="ksg-chips" onClick={(e) => e.stopPropagation()}>
                          {vt.map((s, k) => {
                            const act = k === ti;
                            return <button key={s.id} type="button" data-testid={`button-track-${v.id}-${k}`} onClick={() => go(v.id, k, true)}
                              style={{ color: act ? '#1A2231' : '#FFFFFF', background: act ? '#FFC107' : 'rgba(24,35,44,.45)', borderColor: act ? '#FFC107' : 'rgb(var(--k-w) / .25)' }}>{s.category || s.title}</button>;
                          })}
                        </div>
                        <div className="ksg-player">
                          <button type="button" className="ksg-play" aria-label={isPlaying ? say(`إيقاف ${v.name}`, `Pause ${v.name}`) : say(`تشغيل ${v.name}`, `Play ${v.name}`)} data-testid={`button-play-${v.id}`} onClick={(e) => { e.stopPropagation(); toggle(v.id); }}>
                            {isPlaying ? <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                              : <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z" /></svg>}
                          </button>
                          <div className="ksg-meta">
                            <div className="ksg-meta-row">
                              <span className="ksg-track" data-testid={`text-track-${v.id}`}>{t0?.title}</span>
                              <span className="ksg-time" dir="ltr">{on && sec ? `${fmt(sec)} / ${fmt(d)}` : fmt(d)}</span>
                            </div>
                            <div className="ksg-prog" role="slider" aria-label={say(`تقدّم ${t0?.title || ''}`, `Progress: ${t0?.title || ''}`)} aria-valuemin={0} aria-valuemax={Math.round(d)} aria-valuenow={Math.round(on ? sec : 0)}
                              onClick={on ? seek : (e) => e.stopPropagation()} data-testid={`slider-progress-${v.id}`}>
                              <div style={{ width: `${(pp * 100).toFixed(1)}%`, background: `linear-gradient(270deg,${pal[0]},${pal[1]},${pal[2]})` } as CSSProperties} />
                            </div>
                            {on && mediaError && <div className="ksg-err" role="alert" data-testid="status-media-error">{mediaError === 'play'
                              ? say('تعذّر تشغيل المقطع. حاول مرة أخرى.', "Couldn't play this clip. Please try again.")
                              : say('تعذّر تحميل الملف الصوتي لهذا المقطع.', "Couldn't load the audio for this clip.")}</div>}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="ksg-ctas">
          <div className="ksg-cta">
            <div><div className="ksg-cta-k">{say('للطلاب', 'For students')}</div><div className="ksg-cta-t">{say('الصوت التالي هنا قد يكون صوتك.', 'The next voice here could be yours.')}</div></div>
            <a href={isEn ? WA_COURSE_EN : WA_COURSE} target="_blank" rel="noreferrer" className="ksg-btn" data-testid="link-grads-signup">{say('ابدأ قصتك', 'Start your story')} <span>{arrow}</span></a>
          </div>
          <div className="ksg-cta">
            <div><div className="ksg-cta-k">{say('للعملاء', 'For clients')}</div><div className="ksg-cta-t">{say(<>أعجبك صوت {curName}؟</>, <>Like {curName}&rsquo;s voice?</>)}</div></div>
            <div className="ksg-cta-acts">
              <a href={waVoice} target="_blank" rel="noreferrer" className="ksg-btn ksg-btn--o" data-testid="link-grads-hire">{say('اطلب هذا الصوت', 'Book this voice')} <span>{arrow}</span></a>
              <a href="/voices" className="ksg-all" data-testid="link-grads-all-voices">{say('كل الأصوات', 'All voices')}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

