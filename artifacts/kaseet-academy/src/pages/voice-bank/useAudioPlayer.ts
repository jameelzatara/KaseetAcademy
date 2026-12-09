import { useCallback, useEffect, useRef, useState } from "react";

export type PlayerState = {
  key: string | null; // `${voiceId}:${sampleId}`
  playing: boolean;
  time: number;
  duration: number | null;
  /** Playback failed — the UI shows a translated message. */
  error: boolean;
  loading: boolean;
};

/** One real HTMLAudioElement shared by the list, the profile and the bottom bar. */
export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const keyRef = useRef<string | null>(null);
  const playAttempt = useRef(0);
  const [st, setSt] = useState<PlayerState>({ key: null, playing: false, time: 0, duration: null, error: false, loading: false });

  useEffect(() => {
    const a = new Audio();
    a.preload = "metadata";
    audioRef.current = a;
    const dur = () => (isFinite(a.duration) && a.duration > 0 ? a.duration : null);
    const on: Record<string, () => void> = {
      loadedmetadata: () => setSt((s) => ({ ...s, duration: dur() })),
      durationchange: () => setSt((s) => ({ ...s, duration: dur() })),
      timeupdate: () => setSt((s) => ({ ...s, time: a.currentTime })),
      play: () => setSt((s) => ({ ...s, playing: true, error: false })),
      playing: () => setSt((s) => ({ ...s, playing: true, loading: false })),
      waiting: () => setSt((s) => ({ ...s, loading: true })),
      pause: () => setSt((s) => ({ ...s, playing: false })),
      ended: () => { a.currentTime = 0; setSt((s) => ({ ...s, playing: false, time: 0 })); },
      error: () => setSt((s) => (s.key ? { ...s, playing: false, loading: false, error: true } : s)),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    return () => {
      Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f));
      a.pause();
      a.removeAttribute("src");
      a.load();
    };
  }, []);

  const toggle = useCallback((key: string, src: string, knownDuration?: number) => {
    const a = audioRef.current;
    if (!a || !src) return;
    const attempt = ++playAttempt.current;
    const failed = (error: DOMException) => {
      if (attempt !== playAttempt.current || error.name === "AbortError") return;
      setSt(x => ({ ...x, playing: false, loading: false, error: true }));
    };
    if (keyRef.current === key) {
      if (a.paused) a.play().catch(failed);
      else a.pause();
    } else {
      keyRef.current = key;
      setSt({ key, playing: false, time: 0, duration: knownDuration && knownDuration > 0 ? knownDuration : null, error: false, loading: true });
      a.src = src;
      a.play().catch(failed);
    }
  }, []);

  const playPause = useCallback(() => {
    const a = audioRef.current;
    if (!a || !a.src) return;
    if (a.paused) a.play().catch(() => setSt(x => ({ ...x, playing: false, loading: false, error: true }))); else a.pause();
  }, []);

  const seek = useCallback((ratio: number) => {
    const a = audioRef.current;
    if (!a || !isFinite(a.duration) || a.duration <= 0) return;
    a.currentTime = Math.max(0, Math.min(1, ratio)) * a.duration;
    setSt((s) => ({ ...s, time: a.currentTime }));
  }, []);

  return { st, toggle, playPause, seek };
}

/** Ratio of a click along an LTR track. */
export const clickRatio = (e: React.MouseEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  return (e.clientX - r.left) / r.width;
};
