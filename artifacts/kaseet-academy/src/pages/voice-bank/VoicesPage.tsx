import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useListVoices, type Voice } from "@workspace/api-client-react";
import { useLang } from "@/i18n/LanguageContext";
import SiteFooter from "@/components/SiteFooter";
import { Player, STAGE_REELS, cover as reelCover, hasName } from "@/components/ReelPlayer";
import "./voice-bank.css";
import "./student-work.css";
import { IconHeart, IconPause, IconPlay, IconSearch } from "./icons";
import { SHARE_BASE, fmt, isNew, mediaUrl, sortVoices, sortedSamples, tv, wa } from "./shared";
import { useAudioPlayer, clickRatio } from "./useAudioPlayer";
import { VoiceProfile } from "./VoiceProfile";

const LS_KEY = "kaseet-voice-shortlist";
/** Filter sentinel (never shown as-is). */
const ALL = "الكل";
/** Voices shown before "show more". */
const STEP = 12;
/** Voices that take turns in the hero, in this order. */
const HERO_IDS = [6, 8, 3, 4]; // محمد صفوت، عبدالله الهدار، دينا يغنم، ليلاس جروان
/** Use tiles: stored category → photo + label. Only categories that have recordings show. */
const USES: { key: string; img: string; ar: string; en: string }[] = [
  { key: "إعلاني", img: "ad", ar: "إعلانات", en: "Advertising" },
  { key: "وثائقي", img: "doc", ar: "وثائقيات", en: "Documentaries" },
  { key: "رد آلي", img: "ivr", ar: "رد آلي IVR", en: "IVR / phone systems" },
  { key: "كتب صوتية", img: "book", ar: "كتب صوتية", en: "Audiobooks" },
  { key: "إخباري", img: "news", ar: "أخبار وتقارير", en: "News & reports" },
  { key: "دوبلاج", img: "dub", ar: "دوبلاج", en: "Dubbing" },
  { key: "بودكاست", img: "pod", ar: "بودكاست", en: "Podcasting" },
];
/** Photos for voices that have none yet (staff can replace them from the admin page). */
const STUDIO = [1, 2, 3, 4].map((n) => `/voices-assets/covers/studio-${n}.webp`);
const COVER_BY_ID: Record<number, string> = { 16: "/voices-assets/covers/sally-abu-odeh.webp" };
const coverOf = (v: Voice) => mediaUrl(v.coverUrl) || COVER_BY_ID[v.id] || STUDIO[v.id % STUDIO.length];
const firstSample = (v: Voice, cat?: string) => sortedSamples(v).find((s) => s.audioUrl && (!cat || s.category === cat));
const catsOf = (v: Voice) => [...new Set(sortedSamples(v).map((s) => s.category).filter(Boolean))] as string[];
const BAR_H = Array.from({ length: 48 }, (_, i) => 30 + Math.round(70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))));
const REELS = STAGE_REELS.filter(hasName).slice(0, 6);

function readList(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : [];
  } catch { return []; }
}
const hashId = () => {
  const m = typeof window !== "undefined" ? window.location.hash.match(/^#voice-(\d+)$/) : null;
  return m ? Number(m[1]) : null;
};

/** Decorative waveform; fills with gold as the recording plays. Click to seek when active. */
function Wave({ n, progress, onSeek }: { n: number; progress: number; onSeek?: (r: number) => void }) {
  return (
    <div className="sw-wave" dir="ltr" onClick={onSeek ? (e) => { e.stopPropagation(); onSeek(clickRatio(e)); } : undefined} aria-hidden="true">
      {BAR_H.slice(0, n).map((h, i) => <i key={i} style={{ height: h + "%" }} className={i / n < progress ? "f" : undefined} />)}
    </div>
  );
}

/** Arabic count of voices: صوت واحد، صوتان، 3–10 أصوات، 11+ صوتاً. */
function arVoices(n: number) {
  if (n === 1) return "صوت واحد";
  if (n === 2) return "صوتان";
  if (n >= 3 && n <= 10) return n + " أصوات";
  return n + " صوتاً";
}

export default function VoicesPage() {
  const { tr, isEn, lang, dir } = useLang();
  const { data, isLoading, isError, refetch } = useListVoices();
  const voices = useMemo(() => (data?.voices ?? []).filter((v) => v.published !== false), [data]);
  const { st, toggle, playPause, seek } = useAudioPlayer();
  const arrow = isEn ? "→" : "←";
  const WA_GENERAL = wa(tr("مرحباً، أبحث عن صوت لمشروعي.", "Hi, I'm looking for a voice for my project."));
  const WA_CUSTOM = wa(tr("مرحباً، أبحث عن صوت مخصّص لمشروعي. المواصفات: ", "Hi, I'm looking for a custom voice for my project. Details: "));
  const voiceTitle = (name: string) => tr("صوت " + name + " — كاسيت", name + "'s voice — Kaseet");
  const playErr = tr("تعذّر تشغيل التسجيل.", "Couldn't play this recording.");
  const genderLabel = (g: string) => (g === "ذكر" ? tr("صوت رجالي", "Male voice") : g === "أنثى" ? tr("صوت نسائي", "Female voice") : tv(g, isEn));

  const [q, setQ] = useState("");
  const [use, setUse] = useState(ALL);
  const [gender, setGender] = useState(ALL);
  const [dialect, setDialect] = useState(ALL);
  const [limit, setLimit] = useState(STEP);
  const [profileId, setProfileId] = useState<number | null>(hashId);
  const [list, setList] = useState<number[]>(readList);
  const [toast, setToast] = useState<string | null>(null);
  const [reel, setReel] = useState<number | null>(null);
  const [heroI, setHeroI] = useState(0);
  const toastT = useRef<number | undefined>(undefined);

  const barRef = useRef<HTMLDivElement>(null);
  const [barH, setBarH] = useState(0);
  useEffect(() => {
    document.body.classList.add("vb-body");
    const el = barRef.current;
    const ro = el && "ResizeObserver" in window ? new ResizeObserver(() => setBarH(el.offsetHeight)) : null;
    if (el) { setBarH(el.offsetHeight); ro?.observe(el); }
    return () => { document.body.classList.remove("vb-body"); ro?.disconnect(); };
  }, []);
  useEffect(() => {
    document.title = isEn ? "Kaseet student work — listen and pick your project's voice" : "أعمال طلاب كاسيت — اسمع واختر صوت مشروعك";
  }, [isEn]);
  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(list)); }, [list]);
  useEffect(() => {
    const onHash = () => setProfileId(hashId());
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeProfile(); };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("hashchange", onHash); window.removeEventListener("keydown", onKey); };
  }, []);
  // drop shortlist ids that no longer exist once data arrives
  useEffect(() => {
    if (!data) return;
    const ids = new Set(voices.map((v) => v.id));
    setList((l) => (l.every((i) => ids.has(i)) ? l : l.filter((i) => ids.has(i))));
  }, [data, voices]);

  const flash = (t: string) => { setToast(t); window.clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(null), 2200); };
  const share = (title: string, hash?: string) => {
    const url = SHARE_BASE + (hash ? "#" + hash : "");
    if (navigator.share) { navigator.share({ title, url }).catch(() => {}); return; }
    const done = () => flash(tr("تم نسخ الرابط", "Link copied"));
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => flash(url)); else flash(url);
  };
  const openProfile = (id: number) => { setProfileId(id); history.replaceState(null, "", "#voice-" + id); };
  function closeProfile() { setProfileId(null); if (location.hash.startsWith("#voice-")) history.replaceState(null, "", location.pathname + location.search); }
  const toggleList = (id: number) => setList((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  const byId = useMemo(() => new Map(voices.map((v) => [v.id, v])), [voices]);
  const [activeVoiceId, activeSampleId] = st.key ? st.key.split(":").map(Number) : [null, null];
  const activeVoice = activeVoiceId != null ? byId.get(activeVoiceId) : undefined;
  const activeSample = activeVoice?.samples.find((s) => s.id === activeSampleId);
  const curDur = st.duration ?? (activeSample?.duration || null);
  const progress = curDur ? Math.min(1, st.time / curDur) : 0;

  const playSample = useCallback((v: Voice, sid: number, src: string, d: number) => toggle(`${v.id}:${sid}`, src, d), [toggle]);
  /** Play a voice (optionally a category); pressing the same thing again pauses. */
  const play = (v: Voice, cat?: string) => {
    if (activeVoiceId === v.id && activeSample && (!cat || activeSample.category === cat)) { playPause(); return; }
    const s = firstSample(v, cat);
    if (s) playSample(v, s.id ?? 0, mediaUrl(s.audioUrl), s.duration);
  };
  const isPlaying = (v: Voice, cat?: string) => st.playing && activeVoiceId === v.id && (!cat || activeSample?.category === cat);

  const opts = useMemo(() => {
    const uniq = (a: (string | null | undefined)[]) => [...new Set(a.map((x) => x?.trim()).filter(Boolean))] as string[];
    return { genders: uniq(voices.map((v) => v.gender)), dialects: uniq(voices.map((v) => v.dialect)) };
  }, [voices]);
  const uses = useMemo(() => USES.map((u) => {
    const withIt = voices.filter((v) => v.samples.some((s) => s.category === u.key && s.audioUrl));
    return { ...u, count: withIt.length, example: sortVoices(withIt)[0] };
  }).filter((u) => u.count > 0), [voices]);
  const recCount = useMemo(() => voices.reduce((n, v) => n + v.samples.filter((s) => s.audioUrl).length, 0), [voices]);

  const filtered = useMemo(() => {
    const query = q.trim();
    const ql = query.toLowerCase();
    const rank = (v: Voice) => { const i = HERO_IDS.indexOf(v.id); return i < 0 ? HERO_IDS.length : i; };
    return sortVoices(voices.filter((v) =>
      (!query || v.name.includes(query) || v.name.toLowerCase().includes(ql)) &&
      (use === ALL || v.type === use || v.samples.some((s) => s.category === use)) &&
      (gender === ALL || v.gender === gender) &&
      (dialect === ALL || v.dialect === dialect))).sort((a, b) => rank(a) - rank(b));
  }, [voices, q, use, gender, dialect]);
  const shown = filtered.slice(0, limit);
  const pick = (set: (v: string) => void) => (v: string) => { set(v); setLimit(STEP); };
  const pickUse = (k: string) => {
    setUse((u) => (u === k ? ALL : k)); setLimit(STEP);
    const el = document.getElementById("voices");
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
  };

  // Hero: the chosen voices take turns, unless one of them is playing.
  const heroVoices = useMemo(() => HERO_IDS.map((id) => byId.get(id)).filter(Boolean) as Voice[], [byId]);
  const heroBusy = st.playing && heroVoices.some((v) => v.id === activeVoiceId);
  useEffect(() => {
    if (heroVoices.length < 2 || heroBusy) return;
    const t = window.setInterval(() => setHeroI((i) => (i + 1) % heroVoices.length), 4500);
    return () => window.clearInterval(t);
  }, [heroVoices.length, heroBusy]);
  const hv = heroVoices[heroI % Math.max(1, heroVoices.length)];
  const hs = hv && (sortedSamples(hv).find((s) => s.audioUrl && s.category) || firstSample(hv));

  const names = list.map((i) => byId.get(i)?.name).filter(Boolean) as string[];
  const waList = wa(names.length
    ? tr("مرحباً، أرغب بعرض سعر للأصوات التالية: " + names.join("، ") + ".", "Hi, I'd like a quote for these voices: " + names.join(", ") + ".")
    : tr("مرحباً، أبحث عن صوت لمشروعي.", "Hi, I'm looking for a voice for my project."));
  const profile = profileId != null ? byId.get(profileId) : undefined;
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);

  const Seg = ({ value, opts: o, onPick, allLabel, label }: { value: string; opts: string[]; onPick: (v: string) => void; allLabel: string; label?: (v: string) => string }) => (
    <div className="sw-seg">
      {[ALL, ...o].map((x) => (
        <button key={x} className={value === x ? "on" : undefined} onClick={() => onPick(x)} data-testid={`chip-${x}`}>
          {x === ALL ? allLabel : label ? label(x) : tv(x, isEn)}
        </button>
      ))}
    </div>
  );

  return (
    <div className="vb sw" dir={dir} lang={lang} style={{ ["--vb-bar-h" as string]: barH + "px" }}>
      {/* ── Hero ── */}
      <section className="sw-hero">
        <div className="sw-wrap sw-hero-g">
          <div>
            <span className="sw-eb">{tr("أعمال طلاب كاسيت", "Kaseet student work")}</span>
            <h1>{tr(<>بدأوا طلاباً عندنا…<br /><em>واليوم صاروا صوت مشروعك.</em></>, <>They started as our students…<br /><em>now they can be your project's voice.</em></>)}</h1>
            <p className="sw-lead">{tr(
              "طلاب كاسيت وخرّيجوها، بأصواتهم الحقيقية وتسجيلاتهم من استوديو كاسيت. اسمع، قارن، واختر الصوت الذي يشبه مشروعك، ونرتّب لك التسجيل كاملاً.",
              "Kaseet students and graduates, in their real voices, recorded at the Kaseet studio. Listen, compare and pick the voice that fits your project, and we'll arrange the whole recording.",
            )}</p>
            <div className="sw-btns">
              <a href="#voices" className="sw-btn g" data-testid="link-listen">{tr("اسمع الأصوات", "Hear the voices")} <span>{arrow}</span></a>
              <a href={WA_CUSTOM} target="_blank" rel="noreferrer" className="sw-btn o" data-testid="link-custom-hero">{tr("صف لنا الصوت الذي تبحث عنه", "Describe the voice you need")}</a>
            </div>
            {voices.length > 0 && (
              <div className="sw-stats">
                <div><b className="pop">{voices.length}</b><span>{tr("صوتاً مدرّباً", "trained voices")}</span></div>
                <div><b className="pop">{recCount}</b><span>{tr("تسجيلاً تسمعه الآن", "recordings to hear now")}</span></div>
                <div><b className="pop">{uses.length}</b><span>{tr("مجالات استخدام", "kinds of work")}</span></div>
              </div>
            )}
          </div>
          <div className="sw-hv">
            {hv && hs ? (
              <>
                <div className="sw-rot">
                  {heroVoices.map((v, i) => <div key={v.id} className={"sl" + (v === hv ? " on" : "")}><img src={coverOf(v)} alt={i === heroI ? v.name : ""} /></div>)}
                  <div className="cap">
                    <span>{tr("صوت مختار من خرّيجي كاسيت", "A featured Kaseet graduate")}</span>
                    <b><button onClick={() => openProfile(hv.id)} data-testid="link-hero-voice">{hv.name}</button></b>
                    <small>{[genderLabel(hv.gender), tv(hv.dialect, isEn), ...catsOf(hv).slice(0, 3).map((c) => tv(c, isEn))].filter(Boolean).join(" · ")}</small>
                  </div>
                </div>
                <div className="sw-np">
                  <button className="sw-pb" onClick={() => play(hv)} aria-label={tr("تشغيل", "Play")} data-testid="button-hero-play">
                    {isPlaying(hv) ? <IconPause size={18} /> : <IconPlay size={18} />}
                  </button>
                  <div className="meta">
                    <b>{hv.gender === "أنثى" ? tr("اسمع عيّنة من صوتها", "Hear a sample of her voice") : tr("اسمع عيّنة من صوته", "Hear a sample of his voice")}</b>
                    <small>{tv(hs.category, isEn) || hs.title} · <span className="pop" dir="ltr">{fmt(hs.duration)}</span></small>
                    <Wave n={46} progress={activeVoiceId === hv.id ? progress : 0} onSeek={activeVoiceId === hv.id ? seek : undefined} />
                  </div>
                </div>
                <div className="sw-dots">
                  {heroVoices.map((v, i) => <button key={v.id} className={v === hv ? "on" : undefined} onClick={() => setHeroI(i)} aria-label={v.name} />)}
                </div>
              </>
            ) : <div className="sw-rot sw-skel" />}
          </div>
        </div>
      </section>

      {/* ── Uses ── */}
      {uses.length > 0 && (
        <section className="sw-sec sw-uses-sec">
          <div className="sw-wrap">
            <div className="sw-sh"><div><span className="sw-eb">{tr("ابدأ من مشروعك", "Start from your project")}</span><h2>{tr("ماذا تسجّل؟", "What are you recording?")}</h2><p>{tr("اختر نوع العمل، ونعرض لك الأصوات التي سجّلت فيه.", "Pick the kind of work and we'll show you the voices that have recorded it.")}</p></div></div>
            <div className="sw-uses">
              {uses.map((u, i) => {
                const pl = !!u.example && isPlaying(u.example, u.key);
                return (
                  <div key={u.key} className={"sw-use" + (use === u.key ? " on" : "") + (pl ? " pl" : "")} role="button" tabIndex={0}
                    onClick={() => pickUse(u.key)} onKeyDown={(e) => { if (e.key === "Enter") pickUse(u.key); }} data-testid={`use-${u.img}`}>
                    <img src={`/voices-assets/uses/${u.img}.webp`} alt="" loading="lazy" />
                    <div className="in">
                      <span className="k pop">0{i + 1}</span>
                      <b>{isEn ? u.en : u.ar}</b>
                      <small>{tr(arVoices(u.count) + (u.count === 1 ? " يسجّل فيه" : u.count === 2 ? " يسجّلان فيه" : " تسجّل فيه"), u.count + (u.count === 1 ? " voice" : " voices"))}</small>
                      {u.example && (
                        <button className="ex" onClick={(e) => { e.stopPropagation(); play(u.example!, u.key); }} data-testid={`button-use-example-${u.img}`}>
                          <i>{pl ? <IconPause size={14} /> : <IconPlay size={14} />}</i>
                          <span>{tr("اسمع مثالاً", "Hear an example")}<em> · {u.example.name}</em></span>
                          <span className="eq"><u /><u /><u /><u /></span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Filters ── */}
      <div id="voices" className="sw-fbar">
        <div className="sw-wrap">
          <label className="sw-srch">
            <IconSearch />
            <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={tr("ابحث باسم الصوت", "Search by name")} aria-label={tr("ابحث باسم الصوت", "Search by name")} data-testid="input-search" />
          </label>
          {opts.genders.length > 1 && <Seg value={gender} opts={opts.genders} onPick={pick(setGender)} allLabel={tr("الكل", "All")} label={(g) => g === "ذكر" ? tr("رجالي", "Male") : g === "أنثى" ? tr("نسائي", "Female") : tv(g, isEn)} />}
          {opts.dialects.length > 1 && <Seg value={dialect} opts={opts.dialects} onPick={pick(setDialect)} allLabel={tr("كل اللهجات", "All dialects")} />}
          {use !== ALL && (
            <button className="sw-clear" onClick={() => setUse(ALL)} data-testid="button-clear-use">
              {(() => { const u = USES.find((x) => x.key === use); return u ? (isEn ? u.en : u.ar) : tv(use, isEn); })()} <span aria-hidden="true">×</span>
            </button>
          )}
          {!isLoading && !isError && <span className="sw-cnt" data-testid="text-result-count">{tr(arVoices(filtered.length), filtered.length + (filtered.length === 1 ? " voice" : " voices"))}</span>}
        </div>
      </div>

      {/* ── Voices ── */}
      <section className="sw-sec sw-list">
        <div className="sw-wrap">
          <div className="sw-grid">
            {isLoading && Array.from({ length: 6 }, (_, i) => <div key={i} className="sw-card sw-skel" />)}
            {shown.map((v) => {
              const on = activeVoiceId === v.id;
              const inList = list.includes(v.id);
              const s0 = firstSample(v);
              const dur = on && activeSample ? curDur : s0?.duration;
              const meta = [genderLabel(v.gender), v.age, tv(v.dialect, isEn), v.tones.join(isEn ? ", " : "، ")].filter(Boolean).join(" · ");
              return (
                <article key={v.id} className={"sw-card" + (on ? " on" : "")} data-testid={`card-voice-${v.id}`}>
                  <button className="sw-ph" onClick={() => openProfile(v.id)} aria-label={tr("ملف " + v.name, v.name + "'s profile")}>
                    <img src={coverOf(v)} alt="" loading="lazy" />
                  </button>
                  <div className="sw-cb">
                    <div className="sw-top">
                      <div className="sw-nm">
                        <h3>
                          <button onClick={() => openProfile(v.id)} data-testid={`link-voice-${v.id}`}>{v.name}</button>
                          {v.featured && <span className="sw-feat">{tr("مختار", "Featured")}</span>}
                          {isNew(v) && <span className="sw-feat n">{tr("جديد", "New")}</span>}
                        </h3>
                        {meta && <div className="sw-meta">{meta}</div>}
                      </div>
                      <button className={"sw-heart" + (inList ? " in" : "")} onClick={() => toggleList(v.id)} aria-label={inList ? tr("أزل من القائمة", "Remove from list") : tr("أضف للقائمة", "Add to list")} data-testid={`button-list-${v.id}`}>
                        <IconHeart filled={inList} color={inList ? "#1F2838" : undefined} />
                      </button>
                    </div>
                    <div className="sw-pl">
                      <button className="sw-pb" disabled={!s0} onClick={() => play(v)} aria-label={tr("تشغيل", "Play")} data-testid={`button-play-${v.id}`}>
                        {on && st.playing ? <IconPause size={16} /> : <IconPlay size={16} />}
                      </button>
                      <Wave n={40} progress={on ? progress : 0} onSeek={on ? seek : undefined} />
                      <small className="pop" dir="ltr">{on && st.error ? "!" : dur ? fmt(dur) : ""}</small>
                    </div>
                    <div className="sw-tags">
                      {catsOf(v).map((c) => (
                        <button key={c} className={"sw-tag" + (on && activeSample?.category === c ? " on" : "")} onClick={() => play(v, c)} data-testid={`button-cat-${v.id}-${c}`}>{tv(c, isEn)}</button>
                      ))}
                    </div>
                    <div className="sw-ft">
                      <a className="sw-btn g" target="_blank" rel="noreferrer" data-testid={`link-order-${v.id}`} href={wa(tr(
                        "مرحباً، أرغب بطلب صوت " + v.name + " لمشروعي.",
                        "Hi, I'd like to book " + v.name + "'s voice for my project.",
                      ))}>{tr("اطلب هذا الصوت", "Book this voice")}</a>
                      <button className={"sw-btn o" + (inList ? " in" : "")} onClick={() => toggleList(v.id)}>{inList ? tr("في قائمتك", "In your list") : tr("أضف للقائمة", "Add to list")}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {isError && (
            <div className="vb-empty">{tr("تعذّر تحميل الأصوات.", "Couldn't load the voices.")} <button className="vb-pill" style={{ marginInlineStart: 8 }} onClick={() => refetch()} data-testid="button-retry">{tr("إعادة المحاولة", "Try again")}</button></div>
          )}
          {!isLoading && !isError && filtered.length === 0 && (
            <div className="vb-empty">{tr("لا يوجد صوت مطابق. جرّب تخفيف الفلاتر، أو ", "No matching voices. Try loosening the filters, or ")}<a href={WA_CUSTOM} target="_blank" rel="noreferrer">{tr("اطلب صوتاً مخصّصاً", "request a custom voice")}</a>.</div>
          )}
          {filtered.length > limit && (
            <div className="sw-more"><button className="sw-btn o" onClick={() => setLimit((n) => n + STEP)} data-testid="button-more">{tr("عرض المزيد من الأصوات", "Show more voices")} ({filtered.length - limit})</button></div>
          )}
        </div>
      </section>

      {/* ── Student videos ── */}
      <section className="sw-sec sw-reels-sec">
        <div className="sw-wrap">
          <div className="sw-sh">
            <div><span className="sw-eb">{tr("من مقاعد الدورة… إلى الميكروفون", "From the classroom… to the mic")}</span><h2>{tr("شاهد أعمالهم", "Watch their work")}</h2><p>{tr("مشاهد دوبلاج ووثائقيات وإعلانات صنعها طلابنا خلال الدورات.", "Dubbing scenes, documentaries and ads our students made during their courses.")}</p></div>
            <a className="sw-btn o s" href="/#student-reels">{tr("كل الفيديوهات", "All videos")} <span>{arrow}</span></a>
          </div>
          <div className="sw-reels">
            {REELS.map((r, i) => (
              <button key={r.code} className="sw-rl" onClick={() => setReel(i)} data-testid={`button-reel-${r.code}`}>
                <img src={reelCover(r.code)} alt="" loading="lazy" />
                <span className="pb"><IconPlay size={16} /></span>
                <span className="t">{L(r.title)}<small>{tr("بصوت ", "Voiced by ")}{L(r.who)}</small></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── How we work ── */}
      <section className="sw-sec">
        <div className="sw-wrap">
          <div className="sw-sh"><div><span className="sw-eb">{tr("كيف نعمل معك", "How we work with you")}</span><h2>{tr("ثلاث خطوات… وتستلم تسجيلك", "Three steps to your recording")}</h2></div></div>
          <div className="sw-steps">
            {[
              ["01", tr("اختر الصوت وأرسل النص", "Pick the voice and send the script"), tr("أضف الأصوات التي أعجبتك إلى قائمتك، وأرسل لنا النص والمدّة ومكان النشر.", "Add the voices you liked to your list, and send us the script, length and where it will run.")],
              ["02", tr("نرسل لك عرض السعر", "We send you a quote"), tr("نؤكّد توفّر الصوت، ونتّفق معك على السعر وموعد التسليم.", "We confirm the voice is available and agree the price and delivery date with you.")],
              ["03", tr("تستلم تسجيلاً جاهزاً", "You get a finished recording"), tr("تسجيل في استوديو كاسيت، بإشراف مدرّب ومهندس صوت.", "Recorded at the Kaseet studio, supervised by a coach and a sound engineer.")],
            ].map(([n, t, p]) => (
              <div key={n} className="sw-st"><span className="n pop">{n}</span><b>{t}</b><p>{p}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sw-sec sw-band-sec">
        <div className="sw-wrap">
          <div className="sw-band">
            <div><h2>{tr("لم تجد الصوت المناسب؟", "Didn't find the right voice?")}</h2><p>{tr("صف لنا الصوت الذي تبحث عنه، ونرشّح لك أصواتاً من خرّيجينا غير المعروضين هنا.", "Describe the voice you're after and we'll suggest graduates who aren't listed here.")}</p></div>
            <a href={WA_CUSTOM} target="_blank" rel="noreferrer" className="sw-btn n" data-testid="link-custom">{tr("اطلب صوتاً مخصّصاً", "Request a custom voice")} <span>{arrow}</span></a>
          </div>
        </div>
      </section>

      <SiteFooter />

      {reel != null && <Player start={reel} list={REELS} onClose={() => setReel(null)} />}

      {profile && (
        <VoiceProfile
          voice={profile}
          inList={list.includes(profile.id)}
          player={st}
          onClose={closeProfile}
          onToggleList={() => toggleList(profile.id)}
          onShare={() => share(voiceTitle(profile.name), "voice-" + profile.id)}
          onPlay={(sid, src, d) => playSample(profile, sid, src, d)}
          onSeek={seek}
        />
      )}

      {toast && <div className="vb-toast" role="status" data-testid="status-toast">{toast}</div>}

      <div className="vb-bar" ref={barRef}>
        <div className="vb-wrap">
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: "1 1 320px" }}>
            {activeVoice && activeSample ? (
              <>
                <button className="vb-bplay" onClick={playPause} aria-label={st.playing ? tr("إيقاف مؤقت", "Pause") : tr("تشغيل", "Play")} data-testid="button-player-toggle">
                  {st.playing ? <IconPause size={16} /> : <IconPlay size={16} />}
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontSize: 16, fontWeight: 800, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} data-testid="text-now-playing">
                      {activeVoice.name} <span style={{ fontWeight: 600, color: st.error ? "var(--vb-err)" : "var(--vb-t3)", fontSize: 14 }}>· {st.error ? playErr : activeSample.title}</span>
                    </span>
                    <span className="pop" style={{ fontSize: 12, color: "var(--vb-t3)", flexShrink: 0 }} dir="ltr">{fmt(st.time)} / {fmt(curDur)}</span>
                  </div>
                  <div className="vb-prog" onClick={(e) => seek(clickRatio(e))} data-testid="bar-progress">
                    <div style={{ width: (progress * 100).toFixed(2) + "%" }} />
                  </div>
                </div>
              </>
            ) : (
              <span style={{ fontSize: 15, color: "var(--vb-t3)" }}>{tr("اضغط تشغيل على أيّ صوت لتسمع العيّنة", "Press play on any voice to hear a sample")}</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <a href={WA_GENERAL} target="_blank" rel="noreferrer" className="sw-wa" data-testid="link-contact">{tr("تواصل معنا", "Contact us")}</a>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700, color: "var(--vb-t1b)" }}>
              <IconHeart filled color="#E0A526" />
              <span className="vb-listlbl">{tr("قائمتك:", "Your list:")}</span> <span className="pop" style={{ color: "var(--vb-fg)" }} data-testid="text-list-count">{list.length}</span>
            </div>
            <a href={waList} target="_blank" rel="noreferrer" className={"vb-quote" + (list.length ? " on" : "")} data-testid="link-quote">{tr("اطلب عرض سعر", "Request a quote")} <span>{arrow}</span></a>
          </div>
        </div>
      </div>
    </div>
  );
}
