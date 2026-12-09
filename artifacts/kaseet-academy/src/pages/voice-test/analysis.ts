/**
 * Instant, in-browser measurements of a recording (not the artistic evaluation —
 * a coach does that). Ported from the original standalone page.
 */
import type { Bi } from '@/i18n/LanguageContext';

export type Tone = 'good' | 'ok' | 'bad';
/** Visitor-facing text is bilingual — choose a side with pick(x, lang). */
export interface MetricCard { tone: Tone; label: Bi; value: Bi; note: Bi }
export interface Analysis {
  cards: MetricCard[];
  /** Compact numbers saved with the submission. */
  metrics: Record<string, string | number>;
  durationSec: number;
}

function pitchOf(buf: Float32Array, sr: number): number {
  const a = Math.floor(sr / 400), z = Math.floor(sr / 70);
  let bestLag = -1, best = 0;
  for (let lag = a; lag <= z; lag++) {
    let num = 0, d1 = 0, d2 = 0;
    for (let i = 0; i + lag < buf.length; i++) {
      num += buf[i] * buf[i + lag]; d1 += buf[i] * buf[i]; d2 += buf[i + lag] * buf[i + lag];
    }
    const r = num / (Math.sqrt(d1 * d2) + 1e-12);
    if (r > best) { best = r; bestLag = lag; }
  }
  return best > 0.55 && bestLag > 0 ? sr / bestLag : 0;
}

function pct(values: number[], p: number): number {
  const s = values.slice().sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length)))];
}

export async function analyzeRecording(blob: Blob): Promise<Analysis> {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    const d = buffer.getChannelData(0), sr = buffer.sampleRate, D = buffer.duration;

    // Loudness per 30 ms frame
    const fs = Math.floor(sr * 0.03), rms: number[] = [];
    let peak = 0;
    for (let i = 0; i + fs < d.length; i += fs) {
      let s = 0;
      for (let j = 0; j < fs; j++) { const v = d[i + j]; s += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); }
      rms.push(Math.sqrt(s / fs));
    }
    const noise = pct(rms, 0.10) || 1e-6;
    const thr = Math.max(noise * 3.2, pct(rms, 0.55) * 0.35);
    const voiced = rms.filter((x) => x > thr);
    const vAvg = voiced.reduce((a, c) => a + c, 0) / (voiced.length || 1);
    const snr = 20 * Math.log10(vAvg / noise), lvl = 20 * Math.log10(vAvg || 1e-6);

    // Pauses and longest unbroken phrase
    let pauses = 0, run = 0, bestRun = 0, sil = 0;
    for (const v of rms) {
      if (v > thr) { run++; if (run > bestRun) bestRun = run; if (sil * 0.03 >= 0.25) pauses++; sil = 0; }
      else { sil++; run = 0; }
    }
    const longest = bestRun * 0.03, ppm = pauses / (D / 60);

    // Pitch range (downsampled to ~8 kHz)
    const step = Math.max(1, Math.floor(sr / 8000)), sr2 = sr / step;
    const ds = new Float32Array(Math.floor(d.length / step));
    for (let m = 0; m < ds.length; m++) ds[m] = d[m * step];
    const win = 1024, f0: number[] = [];
    for (let p = 0; p + win < ds.length; p += win * 2) {
      const seg = ds.subarray(p, p + win);
      let e = 0;
      for (let q = 0; q < win; q++) e += seg[q] * seg[q];
      if (Math.sqrt(e / win) <= thr) continue;
      const f = pitchOf(seg, sr2);
      if (f > 60 && f < 420) f0.push(f);
    }
    const lo = f0.length ? pct(f0, 0.10) : 0, hi = f0.length ? pct(f0, 0.90) : 0;
    const semis = lo > 0 && hi > 0 ? 12 * Math.log2(hi / lo) : 0;

    const cards: MetricCard[] = [];
    const dB = (n: number) => `${Math.round(n)} dB`;
    const same = (v: string): Bi => ({ ar: v, en: v });
    const L_CLEAN: Bi = { ar: 'نقاء التسجيل', en: 'Recording clarity' };
    const L_LEVEL: Bi = { ar: 'مستوى الصوت', en: 'Volume level' };
    const L_RANGE: Bi = { ar: 'نطاق التلوين', en: 'Pitch range' };
    const L_BREATH: Bi = { ar: 'إدارة النفس', en: 'Breath control' };
    const L_PAUSE: Bi = { ar: 'إيقاع الوقفات', en: 'Pause rhythm' };
    cards.push(snr >= 30 ? { tone: 'good', label: L_CLEAN, value: same(dB(snr)), note: { ar: 'ممتاز · غرفة هادئة', en: 'Excellent · quiet room' } }
      : snr >= 18 ? { tone: 'ok', label: L_CLEAN, value: same(dB(snr)), note: { ar: 'مقبول للتقييم', en: 'Good enough to evaluate' } }
      : { tone: 'bad', label: L_CLEAN, value: same(dB(snr)), note: { ar: 'ضجيج مرتفع · جرّب مكاناً أهدأ', en: 'Noisy · try a quieter spot' } });
    cards.push(peak >= 0.985 ? { tone: 'bad', label: L_LEVEL, value: same(dB(lvl)), note: { ar: 'مرتفع · قطع في الذروات', en: 'Too loud · peaks are clipping' } }
      : lvl >= -30 && lvl <= -12 ? { tone: 'good', label: L_LEVEL, value: same(dB(lvl)), note: { ar: 'مناسب', en: 'Just right' } }
      : lvl > -12 ? { tone: 'ok', label: L_LEVEL, value: same(dB(lvl)), note: { ar: 'مرتفع · ابتعد قليلاً', en: 'Loud · move back a little' } }
      : { tone: 'bad', label: L_LEVEL, value: same(dB(lvl)), note: { ar: 'منخفض · اقترب من الميكروفون', en: 'Quiet · move closer to the mic' } });
    const range = `${Math.round(lo)}–${Math.round(hi)} Hz`;
    const st = semis.toFixed(1);
    cards.push(semis >= 9 ? { tone: 'good', label: L_RANGE, value: same(range), note: { ar: `واسع · ${st} نصف نغمة`, en: `Wide · ${st} semitones` } }
      : semis >= 5 ? { tone: 'ok', label: L_RANGE, value: same(range), note: { ar: `متوسط · ${st} نصف نغمة`, en: `Moderate · ${st} semitones` } }
      : semis > 0 ? { tone: 'ok', label: L_RANGE, value: same(range), note: { ar: 'ضيّق · مساحة للتلوين', en: 'Narrow · room for more colour' } }
      : { tone: 'ok', label: L_RANGE, value: same('—'), note: { ar: 'لم نتمكّن من القياس بدقّة', en: "Couldn't measure this accurately" } });
    const secs: Bi = { ar: `${longest.toFixed(1)} ث`, en: `${longest.toFixed(1)} s` };
    cards.push(longest >= 8 ? { tone: 'good', label: L_BREATH, value: secs, note: { ar: 'أطول جملة متّصلة · نفس طويل', en: 'Longest unbroken phrase · long breath' } }
      : longest >= 4 ? { tone: 'ok', label: L_BREATH, value: secs, note: { ar: 'أطول جملة متّصلة · جيّد', en: 'Longest unbroken phrase · good' } }
      : { tone: 'ok', label: L_BREATH, value: secs, note: { ar: 'قصير · مساحة للتطوير', en: 'Short · room to grow' } });
    const perMin: Bi = { ar: `${Math.round(ppm)} / دقيقة`, en: `${Math.round(ppm)} / min` };
    cards.push(ppm <= 8 ? { tone: 'ok', label: L_PAUSE, value: perMin, note: { ar: 'متّصل · وقفات قليلة', en: 'Continuous · few pauses' } }
      : ppm <= 22 ? { tone: 'good', label: L_PAUSE, value: perMin, note: { ar: 'متوازن', en: 'Balanced' } }
      : { tone: 'ok', label: L_PAUSE, value: perMin, note: { ar: 'متقطّع · وقفات كثيرة', en: 'Choppy · lots of pauses' } });

    return {
      cards,
      durationSec: Math.round(D * 10) / 10,
      metrics: {
        snr: Math.round(snr), level: Math.round(lvl),
        range: lo ? `${Math.round(lo)}-${Math.round(hi)}` : '', semitones: semis ? semis.toFixed(1) : '',
        breath: longest.toFixed(1), pauses: Math.round(ppm), duration: D.toFixed(1),
      },
    };
  } finally {
    ctx.close().catch(() => {});
  }
}
