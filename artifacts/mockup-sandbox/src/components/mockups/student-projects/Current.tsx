import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Loader2, AlertCircle, Volume2, VolumeX } from 'lucide-react';
import './_group.css';

const projects = [
  {
    id: 'tareq',
    name: 'طارق المومني',
    src: '/audio/tareq-almomani.mp3',
    tags: ['#وثائقي', '#إعلاني', '#قصصي']
  },
  {
    id: 'hanadi',
    name: 'هنادي البلوي',
    src: '/audio/hanadi-albalawi.mp3',
    tags: ['#بودكاست', '#وثائقي', '#توعوي']
  },
  {
    id: 'raghad',
    name: 'رغد يغنم',
    src: '/audio/raghad-yaghnem.mp3',
    tags: ['#تأمل', '#درامي', '#شعر']
  },
  {
    id: 'lilas',
    name: 'ليلاس جروان',
    src: '/audio/lilas-jarwan.mp3',
    tags: ['#إخباري', '#دوبلاج', '#رسمي']
  }
];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function AudioPlayer({
  src,
  title,
  isPlaying,
  onPlay,
  onPause
}: {
  src: string;
  title: string;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Sync isPlaying state with audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      setLoading(true);
      setError(false);
      audio.play().then(() => {
        setLoading(false);
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Audio play error:', err);
          setError(true);
          setLoading(false);
          onPause();
        }
      });
    } else {
      audio.pause();
      setLoading(false);
    }
  }, [isPlaying, onPause]);

  // Stop on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setProgress(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(Number.isFinite(audioRef.current.duration) ? audioRef.current.duration : 0);
      setLoading(false);
    }
  };

  const handleEnded = () => {
    setProgress(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
    onPause();
  };

  const handleError = () => {
    setError(true);
    setLoading(false);
    onPause();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setProgress(v);
    if (audioRef.current) {
      audioRef.current.currentTime = v;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setVolume(v);
    setIsMuted(v === 0);
    if (audioRef.current) {
      audioRef.current.volume = v;
      audioRef.current.muted = (v === 0);
    }
  };

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (audioRef.current) {
      audioRef.current.muted = newMuted;
      if (!newMuted && volume === 0) {
        setVolume(1);
        audioRef.current.volume = 1;
      }
    }
  };

  const base = import.meta.env.BASE_URL || '/';
  const safeBase = base.endsWith('/') ? base : base + '/';
  const audioSrc = src.startsWith('/') ? `${safeBase}${src.slice(1)}` : `${safeBase}${src}`;

  return (
    <div className="flex flex-col gap-3 mt-5">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="none"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onError={handleError}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
      />

      {error && (
        <div role="alert" className="text-red-400 text-sm flex items-center gap-2 mb-2">
          <AlertCircle className="w-4 h-4" />
          <span>عذراً، لم نتمكن من تشغيل المقطع الصوتي.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 bg-[rgba(14,20,31,0.4)] rounded-2xl p-3 border border-[rgba(255,255,255,0.05)]">
        <button
          onClick={isPlaying ? onPause : onPlay}
          className="w-10 h-10 rounded-full bg-[#FFC107] text-[#1A2533] flex items-center justify-center flex-shrink-0 hover:bg-[#FFD54F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label={isPlaying ? `إيقاف ${title}` : `تشغيل ${title}`}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-1" />
          )}
        </button>

        <div className="flex-1 flex items-center gap-3" dir="ltr">
          <span className="text-xs text-[#9DA9BB] font-num w-9 text-right flex-shrink-0">
            {formatTime(progress)}
          </span>
          <div className="flex-1 relative flex items-center">
            <input
              type="range"
              min="0"
              max={duration || 100}
              step="0.1"
              disabled={!duration}
              value={progress}
              onChange={handleSeek}
              className="ka-audio-range w-full"
              aria-label={`شريط التقدم لـ ${title}`}
            />
            {/* Custom track fill */}
            <div 
              className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-[#FFC107] rounded-full pointer-events-none"
              style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }}
            />
          </div>
          <span className="text-xs text-[#9DA9BB] font-num w-9 text-left flex-shrink-0">
            {formatTime(duration)}
          </span>
        </div>

        <div className="flex w-full justify-end items-center gap-2">
          <button
            onClick={toggleMute}
            className="text-[#9DA9BB] hover:text-white transition-colors"
            aria-label={isMuted ? "إلغاء كتم الصوت" : "كتم الصوت"}
          >
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="ka-audio-range w-16"
            aria-label={`التحكم بمستوى الصوت لـ ${title}`}
            dir="ltr"
          />
        </div>
      </div>
    </div>
  );
}

export default function StudentProjectsSection() {
  const [playingId, setPlayingId] = useState<string | null>(null);

  return (
    <section id="student-projects" className="relative py-20 lg:py-28 overflow-hidden bg-[#1A2533]">
      <style dangerouslySetInnerHTML={{__html: `
        .ka-audio-range {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
          cursor: pointer;
          height: 16px;
        }
        .ka-audio-range::-webkit-slider-runnable-track {
          background: rgba(255,255,255,0.1);
          height: 4px;
          border-radius: 2px;
        }
        .ka-audio-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          margin-top: -5px;
          background-color: #FFC107;
          height: 14px;
          width: 14px;
          border-radius: 50%;
          box-shadow: 0 0 0 2px #1A2533;
          position: relative;
          z-index: 2;
        }
        .ka-audio-range:focus-visible::-webkit-slider-thumb {
          box-shadow: 0 0 0 4px rgba(255,193,7,0.3);
        }
        .ka-audio-range::-moz-range-track {
          background: rgba(255,255,255,0.1);
          height: 4px;
          border-radius: 2px;
        }
        .ka-audio-range::-moz-range-thumb {
          border: none;
          background-color: #FFC107;
          height: 14px;
          width: 14px;
          border-radius: 50%;
          box-shadow: 0 0 0 2px #1A2533;
        }
        .ka-audio-range:focus-visible::-moz-range-thumb {
          box-shadow: 0 0 0 4px rgba(255,193,7,0.3);
        }
      `}} />

      {/* Decorative Background layer */}
      <div 
        aria-hidden="true" 
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(255,193,7,0.06), transparent 70%)'
        }}
      />
      
      {/* Geometric Pattern */}
      <div aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none opacity-[0.2]">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="sp-pattern" x="0" y="0" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="16" cy="16" r="1.5" fill="#FFC107" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sp-pattern)" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A2533] via-transparent to-[#1A2533]" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-white text-3xl md:text-4xl font-black mb-4">مشاريع تخرج الطلاب</h2>
          <p className="text-[#9DA9BB] text-lg">
            استمع إلى نماذج من الأداء الصوتي لخريجي كاسيت أكاديمي
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {projects.map((project) => (
            <div 
              key={project.id}
              className="bg-[#22303F] border border-[rgba(255,255,255,0.09)] rounded-2xl p-6 md:p-8 transition-all duration-300 hover:border-[rgba(255,193,7,0.3)] hover:shadow-[0_10px_40px_rgba(0,0,0,0.3),_0_0_24px_rgba(255,193,7,0.08)] group relative overflow-hidden"
            >
              {/* Subtle hover glow inside card */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#FFC107] opacity-0 group-hover:opacity-[0.03] blur-3xl transition-opacity duration-500 rounded-full" />
              
              <div className="relative z-10">
                <div className="flex flex-col items-start gap-4 mb-2">
                  <h3 className="text-white font-bold text-xl md:text-2xl">{project.name}</h3>
                  <div className="flex flex-wrap gap-2">
                    {project.tags.map(tag => (
                      <span 
                        key={tag} 
                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[rgba(255,193,7,0.1)] text-[#FFC107] border border-[rgba(255,193,7,0.2)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                
                <AudioPlayer
                  src={project.src}
                  title={project.name}
                  isPlaying={playingId === project.id}
                  onPlay={() => setPlayingId(project.id)}
                  onPause={() => {
                    if (playingId === project.id) setPlayingId(null);
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
