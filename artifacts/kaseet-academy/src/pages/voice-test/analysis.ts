/**
 * Instant, in-browser measurements of a recording (not the artistic evaluation —
 * a coach does that). Ported from the original standalone page.
 */
export type Tone = 'good' | 'ok' | 'bad';
export interface MetricCard { tone: Tone; label: string; value: string; note: string }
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
    cards.push(snr >= 30 ? { tone: 'good', label: 'نقاء التسجيل', value: dB(snr), note: 'ممتاز · غرفة هادئة' }
      : snr >= 18 ? { tone: 'ok', label: 'نقاء التسجيل', value: dB(snr), note: 'مقبول للتقييم' }
      : { tone: 'bad', label: 'نقاء التسجيل', value: dB(snr), note: 'ضجيج مرتفع · جرّب مكاناً أهدأ' });
    cards.push(peak >= 0.985 ? { tone: 'bad', label: 'مستوى الصوت', value: dB(lvl), note: 'مرتفع · قطع في الذروات' }
      : lvl >= -30 && lvl <= -12 ? { tone: 'good', label: 'مستوى الصوت', value: dB(lvl), note: 'مناسب' }
      : lvl > -12 ? { tone: 'ok', label: 'مستوى الصوت', value: dB(lvl), note: 'مرتفع · ابتعد قليلاً' }
      : { tone: 'bad', label: 'مستوى الصوت', value: dB(lvl), note: 'منخفض · اقترب من الميكروفون' });
    const range = `${Math.round(lo)}–${Math.round(hi)} Hz`;
    cards.push(semis >= 9 ? { tone: 'good', label: 'نطاق التلوين', value: range, note: `واسع · ${semis.toFixed(1)} نصف نغمة` }
      : semis >= 5 ? { tone: 'ok', label: 'نطاق التلوين', value: range, note: `متوسط · ${semis.toFixed(1)} نصف نغمة` }
      : semis > 0 ? { tone: 'ok', label: 'نطاق التلوين', value: range, note: 'ضيّق · مساحة للتلوين' }
      : { tone: 'ok', label: 'نطاق التلوين', value: '—', note: 'لم نتمكّن من القياس بدقّة' });
    cards.push(longest >= 8 ? { tone: 'good', label: 'إدارة النفس', value: `${longest.toFixed(1)} ث`, note: 'أطول جملة متّصلة · نفس طويل' }
      : longest >= 4 ? { tone: 'ok', label: 'إدارة النفس', value: `${longest.toFixed(1)} ث`, note: 'أطول جملة متّصلة · جيّد' }
      : { tone: 'ok', label: 'إدارة النفس', value: `${longest.toFixed(1)} ث`, note: 'قصير · مساحة للتطوير' });
    cards.push(ppm <= 8 ? { tone: 'ok', label: 'إيقاع الوقفات', value: `${Math.round(ppm)} / دقيقة`, note: 'متّصل · وقفات قليلة' }
      : ppm <= 22 ? { tone: 'good', label: 'إيقاع الوقفات', value: `${Math.round(ppm)} / دقيقة`, note: 'متوازن' }
      : { tone: 'ok', label: 'إيقاع الوقفات', value: `${Math.round(ppm)} / دقيقة`, note: 'متقطّع · وقفات كثيرة' });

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
