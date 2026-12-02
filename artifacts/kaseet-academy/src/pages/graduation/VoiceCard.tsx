import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, MessageCircle, Pause, Play, Share2 } from 'lucide-react';
import { mediaUrl, type GraduationProject } from '../GraduationProjectsPage';
import { trackEvent } from '@/lib/analytics';

export const fmtTime = (s: number | null | undefined) =>
  s != null && Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '';

const stylesWord = (n: number) => (n === 1 ? 'لون واحد' : n === 2 ? 'لونان' : n <= 10 ? `${n} ألوان` : `${n} لوناً`);

export function projectLink(id: number) {
  return `https://kaseet.com/graduation-projects#project-${id}`;
}

export interface PlayRequest { id: number; seek: number | null; nonce: number }

export default function VoiceCard({ p, index, request, matchStart, onPlay, onStop }: {
  p: GraduationProject; index: number; request: PlayRequest | null; matchStart: number | null;
  onPlay: (seek: number | null) => void; onStop: () => void;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const stopRef = useRef(onStop); stopRef.current = onStop;
  const pending = useRef<number | null>(null);
  const lastMatch = useRef<number | null>(null);
  const [t, setT] = useState(0);
  const [metaD, setMetaD] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shared, setShared] = useState<'' | 'copied' | 'err'>('');
  const playing = request?.id === p.id;
  const segments = useMemo(() => p.segments ?? [], [p.segments]);
  const d = metaD || p.durationSeconds || 0;
  const src = mediaUrl(p.audioUrl) ?? '';
  const portrait = mediaUrl(p.coverUrl);
  const accent = p.accent ?? 'gold';

  useEffect(() => {
    const a = ref.current; if (!a) return;
    if (!playing) { pending.current = null; a.pause(); setLoading(false); return; }
    const seek = request?.seek;
    if (seek != null) {
      if (a.readyState >= 1) { a.currentTime = seek; setT(seek); } else { pending.current = seek; setT(seek); }
    }
    setFailed(false); setLoading(true);
    let cancelled = false;
    a.play().then(() => {
      setLoading(false);
      if (cancelled || a.paused) return;
      const position = pending.current ?? a.currentTime;
      const style = [...segments].reverse().find(s => position >= s.startSeconds)?.label ?? p.category ?? '';
      trackEvent('graduation_voice_play', { project_id: p.id, style });
    }).catch((e: DOMException) => {
      if (e.name === 'AbortError') return;
      setFailed(true); setLoading(false); stopRef.current();
    });
    return () => { cancelled = true; };
  }, [playing, request?.nonce, request?.seek]);

  useEffect(() => {
    const a = ref.current;
    return () => { a?.pause(); };
  }, []);

  useEffect(() => { if (!shared) return; const x = setTimeout(() => setShared(''), 2200); return () => clearTimeout(x); }, [shared]);

  // Segment spans (RTL order = chip order)
  const spans = useMemo(() => {
    if (!segments.length) return [{ label: '', start: 0, end: d }];
    return segments.map((s, i) => ({ label: s.label, start: s.startSeconds, end: i < segments.length - 1 ? segments[i + 1].startSeconds : d }));
  }, [segments, d]);
  let current = -1;
  if (segments.length && (playing || t > 0)) segments.forEach((s, i) => { if (t >= s.startSeconds) current = i; });

  const meta = ['عيّنة صوتية'];
  if (segments.length) meta.push(stylesWord(segments.length)); else if (p.category) meta.push(p.category);
  if (d) meta.push(fmtTime(d));

  const initials = p.studentName.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(' ');

  function startFromButton() {
    const a = ref.current;
    const fresh = !a || a.currentTime < 0.5 || a.ended;
    const changedStyle = matchStart !== lastMatch.current;
    lastMatch.current = matchStart;
    onPlay(fresh || changedStyle ? matchStart : null);
  }

  async function share() {
    const url = projectLink(p.id);
    const copied = () => {
      setShared('copied');
      trackEvent('graduation_voice_share', { project_id: p.id, method: 'clipboard' });
    };
    try {
      if (navigator.share) {
        await navigator.share({ title: `${p.studentName} — كاسيت`, url });
        trackEvent('graduation_voice_share', { project_id: p.id, method: 'native' });
        return;
      }
      await navigator.clipboard.writeText(url); copied();
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      try { await navigator.clipboard.writeText(url); copied(); } catch { setShared('err'); }
    }
  }

  const wa = `https://wa.me/962771052222?text=${encodeURIComponent(`مرحباً كاسيت، أود طلب صوت الخرّيج/ة ${p.studentName} لمشروعي.\n${projectLink(p.id)}`)}`;

  return (
    <article id={`project-${p.id}`} className={`vc vc--${accent}${playing ? ' is-playing' : ''}`} style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
      <div className="vc__media">
        {portrait ? <img src={portrait} alt={`صورة ${p.studentName}`} loading="lazy" /> : <div className="vc__mono" aria-hidden="true">{initials}</div>}
        <span className="vc__tint" aria-hidden="true" />
        <span className="vc__num">{String(index + 1).padStart(2, '0')}</span>
        {playing && <span className="vc__now"><i /><i /><i /> يُشغَّل الآن</span>}
      </div>
      <div className="vc__body">
        <h3>{p.studentName}</h3>
        <div className="vc__meta">{meta.join(' · ')}</div>
        {p.description && <p>{p.description}</p>}

        {segments.length > 0 && (
          <div className="vc__chips">
            {segments.map((s, i) => (
              <button key={s.label} type="button" className={i === current && playing ? 'on' : ''}
                onClick={() => {
                  trackEvent('graduation_segment_select', { project_id: p.id, style: s.label, source: 'chip' });
                  onPlay(s.startSeconds);
                }} aria-label={`تشغيل ${s.label} من ${fmtTime(s.startSeconds)}`}>
                {s.label}<span>{fmtTime(s.startSeconds)}</span>
              </button>
            ))}
          </div>
        )}

        {/* The duration comes from the database; only probe the file when it's
            missing, so opening the page doesn't hit storage once per card. */}
        <audio ref={ref} src={src} preload={p.durationSeconds ? 'none' : 'metadata'}
          onTimeUpdate={() => setT(ref.current?.currentTime ?? 0)}
          onLoadedMetadata={() => {
            const a = ref.current!; if (Number.isFinite(a.duration)) setMetaD(a.duration);
            if (pending.current != null) { a.currentTime = pending.current; pending.current = null; }
          }}
          onWaiting={() => playing && setLoading(true)} onPlaying={() => setLoading(false)}
          onEnded={() => { setT(0); stopRef.current(); }}
          onError={() => { if (playing) { setFailed(true); setLoading(false); stopRef.current(); } }} />

        <div className="vc__player">
          <button type="button" className="vc__play" onClick={playing ? onStop : startFromButton} aria-label={playing ? `إيقاف ${p.studentName}` : `تشغيل ${p.studentName}`}>
            {loading ? <Loader2 size={18} className="gp-spin" /> : playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <div className="vc__bars" role="group" aria-label="تقدّم التشغيل">
            {spans.map((s, i) => {
              const len = Math.max(0.001, s.end - s.start);
              const fill = d ? Math.max(0, Math.min(1, (t - s.start) / len)) : 0;
              return (
                <button key={i} type="button" className="vc__bar" style={{ flexGrow: d ? len : 1 }} disabled={!d && !segments.length}
                  onClick={e => {
                    if (s.label) trackEvent('graduation_segment_select', { project_id: p.id, style: s.label, source: 'bar' });
                    if (!d) return onPlay(s.start);
                    const r = e.currentTarget.getBoundingClientRect();
                    const frac = segments.length ? 0 : (r.right - e.clientX) / r.width;
                    onPlay(s.start + frac * len);
                  }}
                  aria-label={s.label ? `انتقال إلى ${s.label}` : 'انتقال'}>
                  <i style={{ transform: `scaleX(${fill})` }} />
                </button>
              );
            })}
          </div>
          <span className="vc__time">{playing || t > 0 ? `${fmtTime(t) || '0:00'} / ` : ''}{fmtTime(d) || '--:--'}</span>
        </div>
        {failed && <div className="gp-card__err" role="alert"><AlertCircle size={14} /> تعذّر تشغيل الملف الصوتي.</div>}

        <div className="vc__actions">
          <a className="vc__req" href={wa} target="_blank" rel="noopener noreferrer"
            onClick={() => {
              // Click intent only: this does not confirm an enquiry or a sale.
              trackEvent('graduation_whatsapp_click', {
                project_id: p.id, style: segments[current]?.label ?? p.category ?? '',
                intent: 'request_voice',
              });
            }}><MessageCircle size={15} /> اطلب هذا الصوت</a>
          <button type="button" className="vc__share" onClick={share} aria-label="مشاركة رابط العيّنة">
            {shared === 'copied' ? <><Check size={15} /> نُسخ الرابط</> : shared === 'err' ? 'تعذّر النسخ' : <><Share2 size={15} /> مشاركة</>}
          </button>
        </div>
      </div>
    </article>
  );
}
