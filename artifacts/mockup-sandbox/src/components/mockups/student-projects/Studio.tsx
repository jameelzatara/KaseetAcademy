import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import './Studio.css';

const projects = [
  { id: 'tareq', name: 'طارق المومني', src: '/audio/tareq-almomani.mp3', tags: ['#وثائقي', '#إعلاني', '#قصصي'] },
  { id: 'hanadi', name: 'هنادي البلوي', src: '/audio/hanadi-albalawi.mp3', tags: ['#بودكاست', '#وثائقي', '#توعوي'] },
  { id: 'raghad', name: 'رغد يغنم', src: '/audio/raghad-yaghnem.mp3', tags: ['#تأمل', '#درامي', '#شعر'] },
  { id: 'lilas', name: 'ليلاس جروان', src: '/audio/lilas-jarwan.mp3', tags: ['#إخباري', '#دوبلاج', '#رسمي'] }
];

const time = (seconds: number) => {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
};

function Player({ src, title, isPlaying, onPlay, onPause }: {
  src: string; title: string; isPlaying: boolean; onPlay: () => void; onPause: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const playAttempt = useRef(0);
  const playRef = useRef(onPlay);
  const pauseRef = useRef(onPause);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  playRef.current = onPlay;
  pauseRef.current = onPause;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const attempt = ++playAttempt.current;
    if (!isPlaying) {
      audio.pause();
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    audio.play().then(() => {
      if (playAttempt.current === attempt) setLoading(false);
    }).catch((error: DOMException) => {
      if (playAttempt.current !== attempt || error.name === 'AbortError') return;
      setFailed(true);
      setLoading(false);
      pauseRef.current();
    });
  }, [isPlaying]);

  useEffect(() => () => {
    playAttempt.current += 1;
    audioRef.current?.pause();
  }, []);

  const progressFill = duration ? `${Math.min(100, (progress / duration) * 100)}%` : '0%';
  const volumeFill = `${(muted ? 0 : volume) * 100}%`;
  const base = import.meta.env.BASE_URL || '/';
  const audioSrc = `${base.endsWith('/') ? base : `${base}/`}${src.replace(/^\//, '')}`;

  return (
    <div className="ka-player">
      <audio ref={audioRef} src={audioSrc} preload="none" onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(Number.isFinite(audioRef.current?.duration) ? audioRef.current!.duration : 0)}
        onWaiting={() => isPlaying && setLoading(true)} onPlaying={() => setLoading(false)}
        onEnded={() => { setProgress(0); pauseRef.current(); }}
        onError={() => { setLoading(false); setFailed(true); pauseRef.current(); }} />
      {failed && <div role="alert" className="ka-player__error"><AlertCircle size={15} /><span>تعذّر تشغيل العيّنة الصوتية.</span></div>}
      <div className="ka-player__bar">
        <button className="ka-player__play" type="button" onClick={isPlaying ? onPause : onPlay} disabled={loading} aria-label={isPlaying ? `إيقاف ${title}` : `تشغيل ${title}`}>
          {loading ? <Loader2 size={18} className="ka-spin" /> : isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{ transform: 'translateX(-1px)' }} />}
        </button>
        <div className="ka-player__seek">
          <input className="ka-range" style={{ '--fill': progressFill } as React.CSSProperties} type="range" min="0" max={duration || 100} step="0.1" disabled={!duration} value={progress} onChange={(event) => { const value = Number(event.target.value); setProgress(value); if (audioRef.current) audioRef.current.currentTime = value; }} aria-label={`شريط تقدم ${title}`} />
          <span className="ka-player__time ka-num">{time(progress)} / {time(duration)}</span>
        </div>
        <div className="ka-player__volume">
          <button type="button" onClick={() => { const next = !muted; setMuted(next); if (audioRef.current) audioRef.current.muted = next; }} aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}>
            {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <input className="ka-range" style={{ '--fill': volumeFill } as React.CSSProperties} type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume} onChange={(event) => { const value = Number(event.target.value); setVolume(value); setMuted(value === 0); if (audioRef.current) { audioRef.current.volume = value; audioRef.current.muted = value === 0; } }} aria-label={`مستوى صوت ${title}`} />
        </div>
      </div>
    </div>
  );
}

export default function Studio() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  return (
    <section id="student-projects" className="ka-studio" aria-labelledby="studio-title">
      <div className="ka-studio__geometry" aria-hidden="true"><div className="ka-studio__capsule" /><div className="ka-studio__ring" /><div className="ka-studio__wave" /></div>
      <div className="ka-studio__wrap">
        <header className="ka-studio__header">
          <span className="ka-studio__eyebrow"><i />أصوات تخرجت من الاستوديو</span>
          <h2 className="ka-studio__title" id="studio-title">مشاريع تخرج <em>الطلاب</em></h2>
          <p className="ka-studio__intro">أربع عيّنات مختارة من الأداء الصوتي لخريجي كاسيت أكاديمي. استمع للتفاصيل التي تصنع حضوراً يُسمع.</p>
        </header>
        <div className="ka-studio__grid">
          {projects.map((project, index) => (
            <article className="ka-studio__card" key={project.id}>
              <div className="ka-studio__card-head"><h3 className="ka-studio__name">{project.name}</h3><span className="ka-studio__index ka-num">0{index + 1}</span></div>
              <div className="ka-studio__tags">{project.tags.map((tag) => <span className="ka-studio__tag" key={tag}>{tag}</span>)}</div>
              <Player src={project.src} title={project.name} isPlaying={playingId === project.id} onPlay={() => setPlayingId(project.id)} onPause={() => setPlayingId((current) => current === project.id ? null : current)} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}