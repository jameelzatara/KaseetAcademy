import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, Radio } from 'lucide-react';
import VoiceCard, { type PlayRequest } from './graduation/VoiceCard';
import SiteFooter from '@/components/SiteFooter';
import { usePageMeta } from '@/hooks/usePageMeta';
import { trackEvent } from '@/lib/analytics';
import studioFoam from '@assets/optimized/auto/Wide-website-background-texture-close-up-of-a-professional-rec_1791299406387.webp';
import studioDiffuser from '@assets/optimized/auto/kaseet-studio-diffuser.webp';
import './GraduationProjectsPage.css';

export interface GraduationProject {
  id: number;
  title: string;
  studentName: string;
  category: string | null;
  description: string | null;
  audioUrl: string;
  coverUrl: string | null;
  segments?: { label: string; startSeconds: number }[];
  durationSeconds?: number | null;
  accent?: 'gold' | 'orange' | 'red' | 'cream';
  published: boolean;
  createdAt: string;
}

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
const asset = (p: string) => `${BASE}${p.replace(/^\//, '')}`;

/** Resolve stored media paths (object paths, absolute URLs, or site-relative). */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return path.startsWith('/api/graduation-projects/media/') ? path : null;
}

// Hero pills: [portrait|null, height %, tone]
const PILLS: { img: string | null; h: number; tone: string }[] = [
  { img: null, h: 48, tone: 'gold' },
  { img: 'graduation/p1.jpg', h: 100, tone: 'gold' },
  { img: 'graduation/p2.jpg', h: 80, tone: 'orange' },
  { img: null, h: 46, tone: 'orange' },
  { img: 'graduation/p3.jpg', h: 92, tone: 'red' },
  { img: 'graduation/p4.jpg', h: 80, tone: 'cream' },
  { img: null, h: 44, tone: 'gold' },
];

export default function GraduationProjectsPage() {
  usePageMeta({
    title: 'مشاريع التخرج',
    description: 'استمع إلى مشاريع خريجي كاسيت في التعليق والأداء الصوتي، واكتشف نتاج رحلتهم التدريبية في الاستوديو.',
  });
  const [projects, setProjects] = useState<GraduationProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [req, setReq] = useState<PlayRequest | null>(null);
  const nonce = useRef(0);
  const play = useCallback((id: number, seek: number | null) => setReq({ id, seek, nonce: ++nonce.current }), []);
  const stop = useCallback((id: number) => setReq(cur => (cur?.id === id ? null : cur)), []);
  const scrolled = useRef(false);
  const [cat, setCat] = useState<string>('all');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/graduation-projects', { credentials: 'include' });
      const data = await r.json().catch(() => null);
      if (!r.ok) throw new Error(data?.error ?? `خطأ (${r.status})`);
      setProjects((data?.projects ?? []).filter((p: GraduationProject) => p.published !== false));
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'تعذّر تحميل المشاريع');
    }
  }, []);

  useEffect(() => {
    load();
    const iv = setInterval(load, 15000);
    const onFocus = () => load();
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(iv); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVis); };
  }, [load]);

  const cats = useMemo(() => {
    const set = new Set<string>();
    (projects ?? []).forEach(p => { (p.segments ?? []).forEach(x => set.add(x.label)); if (p.category) set.add(p.category); });
    return Array.from(set);
  }, [projects]);
  const matches = (p: GraduationProject, c: string) => (p.segments ?? []).some(x => x.label === c) || p.category === c;
  const segStart = (p: GraduationProject, c: string) => (p.segments ?? []).find(x => x.label === c)?.startSeconds ?? null;
  const shown = useMemo(() => (projects ?? []).filter(p => cat === 'all' || matches(p, cat)), [projects, cat]);

  function pickFilter(c: string) {
    trackEvent('graduation_style_filter', { style: c });
    setCat(c);
    if (c === 'all') return;
    const first = (projects ?? []).find(p => segStart(p, c) != null);
    if (first) play(first.id, segStart(first, c));
    else setReq(null);
  }

  useEffect(() => {
    if (scrolled.current || !projects?.length) return;
    const m = window.location.hash.match(/^#project-(\d+)$/);
    scrolled.current = true;
    if (!m) return;
    requestAnimationFrame(() => document.getElementById(`project-${m[1]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [projects]);

  return (
    <div className="gp-page" dir="rtl">
      <section className="gp-hero" style={{ backgroundImage: `linear-gradient(rgba(26,37,51,.75),rgba(26,37,51,.75)), url("${studioFoam}")` }}>
        <div className="gp-hero__wrap">
          <div className="gp-hero__copy">
            <span className="gp-eyebrow"><Radio size={14} /> من استوديو كاسيت</span>
            <h1>مشاريع <em>التخرّج</em></h1>
            <p>كل مشروع هنا هو أول عمل احترافي في مسيرة صوت جديد: أداء تدرّب عليه أسابيع، وسُجّل وأُنتج في استوديو كاسيت. استمع… واختر الصوت المناسب لمشروعك.</p>
            <div className="gp-actions">
              <a href="#gp-list" className="gp-cta">استمع إلى المشاريع</a>
              <a className="gp-cta gp-cta--outline" href={`https://wa.me/962771052222?text=${encodeURIComponent('مرحباً كاسيت، أود طلب صوت احترافي لمشروعي والتعرّف على أصوات الخريجين المتاحة.')}`} target="_blank" rel="noopener noreferrer">اطلب صوتاً لمشروعك</a>
            </div>
          </div>
          <div className="gp-pills" aria-hidden="true">
            {PILLS.map((pl, i) => (
              <div key={i} className={`gp-pill gp-pill--${pl.tone}`} style={{ height: `${pl.h}%`, animationDelay: `${i * 90}ms` }}>
                {pl.img && <img src={asset(pl.img)} alt="" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="gp-list" className="gp-list" style={{ backgroundImage: `linear-gradient(#1E2738 0px, rgba(30,39,56,0) 120px), linear-gradient(rgba(30,39,56,.84),rgba(30,39,56,.84)), url("${studioDiffuser}")` }}>
        <div className="gp-list__wrap">
          <header className="gp-list__head">
            <h2>استمع إلى أصوات الخرّيجين</h2>
            {projects && projects.length > 0 && <span className="gp-count">{projects.length} مشروع</span>}
          </header>

          {cats.length > 1 && (
            <div className="gp-filters" role="tablist">
              <button className={cat === 'all' ? 'on' : ''} onClick={() => pickFilter('all')}>الكل</button>
              {cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => pickFilter(c)}>{c}</button>)}
            </div>
          )}

          {projects === null && !error && (
            <div className="gp-grid">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="gp-skel"><i /><b /><b /><b /></div>)}
            </div>
          )}

          {error && projects === null && (
            <div className="gp-state">
              <AlertCircle size={28} />
              <h3>تعذّر تحميل المشاريع</h3>
              <p>{error}</p>
              <button onClick={() => { setError(null); load(); }}><RefreshCw size={14} /> إعادة المحاولة</button>
            </div>
          )}

          {projects !== null && projects.length === 0 && (
            <div className="gp-state">
              <div className="gp-state__wave" aria-hidden="true">{Array.from({ length: 7 }).map((_, i) => <i key={i} />)}</div>
              <h3>لا توجد مشاريع منشورة بعد</h3>
              <p>يعمل فريق الاستوديو على تجهيز تسجيلات الدفعة الحالية. ستظهر هنا فور نشرها.</p>
            </div>
          )}

          {shown.length > 0 && (
            <div className="gp-grid">
              {shown.map((p, i) => (
                <VoiceCard key={p.id} p={p} index={i} request={req?.id === p.id ? req : null}
                  matchStart={cat === 'all' ? null : segStart(p, cat)}
                  onPlay={seek => play(p.id, seek)} onStop={() => stop(p.id)} />
              ))}
            </div>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
