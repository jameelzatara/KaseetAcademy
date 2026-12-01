import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import './StudioCornerLight.css';

const projects = [
  { id: 'tareq', name: 'طارق المومني', src: '/audio/tareq-almomani.mp3', tags: ['#وثائقي', '#إعلاني', '#قصصي'] },
  { id: 'hanadi', name: 'هنادي البلوي', src: '/audio/hanadi-albalawi.mp3', tags: ['#بودكاست', '#وثائقي', '#توعوي'] },
  { id: 'raghad', name: 'رغد يغنم', src: '/audio/raghad-yaghnem.mp3', tags: ['#تأمل', '#درامي', '#شعر'] },
  { id: 'lilas', name: 'ليلاس جروان', src: '/audio/lilas-jarwan.mp3', tags: ['#إخباري', '#دوبلاج', '#رسمي'] }
];

const time = (seconds: number) => Number.isFinite(seconds)
  ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
  : '0:00';

function Player({ src, title, isPlaying, onPlay, onPause }: {
  src: string; title: string; isPlaying: boolean; onPlay: () => void; onPause: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const attemptRef = useRef(0);
  const pauseRef = useRef(onPause);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  pauseRef.current = onPause;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const attempt = ++attemptRef.current;
    if (!isPlaying) { audio.pause(); setLoading(false); return; }
    setLoading(true);
    setFailed(false);
    audio.play().then(() => {
      if (attemptRef.current === attempt) setLoading(false);
    }).catch((error: DOMException) => {
      if (attemptRef.current !== attempt || error.name === 'AbortError') return;
      setFailed(true); setLoading(false); pauseRef.current();
    });
  }, [isPlaying]);

  useEffect(() => () => { attemptRef.current += 1; audioRef.current?.pause(); }, []);
  const base = import.meta.env.BASE_URL || '/';
  const audioSrc = `${base.endsWith('/') ? base : `${base}/`}${src.replace(/^\//, '')}`;
  const progressFill = duration ? `${Math.min(100, progress / duration * 100)}%` : '0%';
  const volumeFill = `${(muted ? 0 : volume) * 100}%`;

  return <div className="kacl-player">
    <audio ref={audioRef} src={audioSrc} preload="none"
      onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)}
      onLoadedMetadata={() => setDuration(Number.isFinite(audioRef.current?.duration) ? audioRef.current!.duration : 0)}
      onWaiting={() => isPlaying && setLoading(true)} onPlaying={() => setLoading(false)}
      onEnded={() => { setProgress(0); pauseRef.current(); }}
      onError={() => { setLoading(false); setFailed(true); pauseRef.current(); }} />
    {failed && <div role="alert" className="kacl-error"><AlertCircle size={15} /><span>تعذّر تشغيل العيّنة الصوتية.</span></div>}
    <div className="kacl-player__bar">
      <button className="kacl-play" type="button" onClick={isPlaying ? onPause : onPlay} disabled={loading} aria-label={isPlaying ? `إيقاف ${title}` : `تشغيل ${title}`}>
        {loading ? <Loader2 size={18} className="kacl-spin" /> : isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </button>
      <div className="kacl-seek">
        <input className="kacl-range" style={{ '--fill': progressFill } as React.CSSProperties} type="range" min="0" max={duration || 100} step="0.1" disabled={!duration} value={progress}
          onChange={(event) => { const value = Number(event.target.value); setProgress(value); if (audioRef.current) audioRef.current.currentTime = value; }} aria-label={`شريط تقدم ${title}`} />
        <span className="kacl-time">{time(progress)} / {time(duration)}</span>
      </div>
      <div className="kacl-volume">
        <button type="button" onClick={() => { const next = !muted; setMuted(next); if (audioRef.current) audioRef.current.muted = next; }} aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}>
          {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <input className="kacl-range" style={{ '--fill': volumeFill } as React.CSSProperties} type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume}
          onChange={(event) => { const value = Number(event.target.value); setVolume(value); setMuted(value === 0); if (audioRef.current) { audioRef.current.volume = value; audioRef.current.muted = value === 0; } }} aria-label={`مستوى صوت ${title}`} />
      </div>
    </div>
  </div>;
}

export default function StudioCornerLight() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  return <section id="student-projects" className="kacl-studio" aria-labelledby="kacl-title">
    <div className="kacl-light" aria-hidden="true" />
    <div className="kacl-wrap">
      <header className="kacl-header">
        <span className="kacl-eyebrow"><i /> أصوات تخرجت من الاستوديو</span>
        <h2 className="kacl-title" id="kacl-title">مشاريع تخرج <em>الطلاب</em></h2>
        <p className="kacl-intro">أربع عيّنات مختارة من الأداء الصوتي لخريجي كاسيت أكاديمي. استمع للتفاصيل التي تصنع حضوراً يُسمع.</p>
      </header>
      <div className="kacl-grid">
        {projects.map((project, index) => <article className="kacl-card" key={project.id}>
          <div className="kacl-card__head"><h3>{project.name}</h3><span className="kacl-index">0{index + 1}</span></div>
          <div className="kacl-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          <Player src={project.src} title={project.name} isPlaying={playingId === project.id}
            onPlay={() => setPlayingId(project.id)} onPause={() => setPlayingId((current) => current === project.id ? null : current)} />
        </article>)}
      </div>
      <div className="kacl-foot"><span>استمع إلى أعمال خريجينا</span><span className="kacl-foot__line" /><span className="kacl-foot__mark">KA / صوتك يبدأ هنا</span></div>
    </div>
  </section>;
}
