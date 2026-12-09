import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useListVoices, type Voice } from "@workspace/api-client-react";
import { Sun, Moon } from "lucide-react";
import { useLang } from "@/i18n/LanguageContext";
import { useTheme } from "@/theme/ThemeContext";
import "./voice-bank.css";
import { Cover, IconChevron, IconHeart, IconPause, IconPlay, IconSearch, IconShare } from "./icons";
import { HERO, LOGO, PER_PAGE, SHARE_BASE, fmt, isNew, mediaUrl, rec, sortVoices, sortedSamples, tv, wa } from "./shared";
import { useAudioPlayer, clickRatio } from "./useAudioPlayer";
import { VoiceProfile } from "./VoiceProfile";

const LS_KEY = "kaseet-voice-shortlist";
/** Filter sentinel (never shown as-is). */
const ALL = "الكل";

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

function Chips({ label, value, opts, onPick, allLabel }: { label?: string; value: string; opts: string[]; onPick: (v: string) => void; allLabel?: string }) {
  const { tr, isEn } = useLang();
  return (
    <>
      {label && <span className="lbl">{label}</span>}
      {[ALL, ...opts].map((o) => (
        <button key={o} className={"vb-chip" + (value === o ? " on" : "")} onClick={() => onPick(o)} data-testid={`chip-${o}`}>
          {o === ALL ? (allLabel || tr("الكل", "All")) : tv(o, isEn)}
        </button>
      ))}
    </>
  );
}

export default function VoicesPage() {
  const { tr, isEn, lang, dir, setLang } = useLang();
  const { isLight, toggle: toggleTheme } = useTheme();
  const { data, isLoading, isError, refetch } = useListVoices();
  const voices = useMemo(() => (data?.voices ?? []).filter((v) => v.published !== false), [data]);
  const { st, toggle, playPause, seek } = useAudioPlayer();
  const arrow = isEn ? "→" : "←";
  const WA_GENERAL = wa(tr("مرحباً، أبحث عن صوت لمشروعي.", "Hi, I'm looking for a voice for my project."));
  const WA_CUSTOM = wa(tr("مرحباً، أبحث عن صوت مخصّص لمشروعي. المواصفات: ", "Hi, I'm looking for a custom voice for my project. Details: "));
  const voiceTitle = (name: string) => tr("صوت " + name + " — كاسيت", name + "'s voice — Kaseet");
  const playErr = tr("تعذّر تشغيل التسجيل.", "Couldn't play this recording.");

  const [q, setQ] = useState("");
  const [use, setUse] = useState(ALL);
  const [gender, setGender] = useState(ALL);
  const [age, setAge] = useState(ALL);
  const [dialect, setDialect] = useState(ALL);
  const [page, setPage] = useState(0);
  const [profileId, setProfileId] = useState<number | null>(hashId);
  const [list, setList] = useState<number[]>(readList);
  const [toast, setToast] = useState<string | null>(null);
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
    document.title = isEn ? "Kaseet Voice bank — listen and pick your project's voice" : "بنك أصوات كاسيت — اسمع واختر صوت مشروعك";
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

  const opts = useMemo(() => {
    const uniq = (a: string[]) => [...new Set(a.map((x) => x?.trim()).filter(Boolean))];
    return {
      uses: uniq(voices.flatMap((v) => [v.type, ...v.samples.map((s) => s.category)])),
      genders: uniq(voices.map((v) => v.gender)),
      ages: uniq(voices.map((v) => v.age)),
      dialects: uniq(voices.map((v) => v.dialect)),
    };
  }, [voices]);

  const filtered = useMemo(() => {
    const query = q.trim();
    const ql = query.toLowerCase();
    return sortVoices(voices.filter((v) =>
      (!query || v.name.includes(query) || v.name.toLowerCase().includes(ql)) &&
      (use === ALL || v.type === use || v.samples.some((s) => s.category === use)) &&
      (gender === ALL || v.gender === gender) &&
      (age === ALL || v.age === age) &&
      (dialect === ALL || v.dialect === dialect)));
  }, [voices, q, use, gender, age, dialect]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const cur = Math.min(page, pageCount - 1);
  const shown = filtered.slice(cur * PER_PAGE, (cur + 1) * PER_PAGE);
  const goPage = (p: number) => {
    setPage(Math.max(0, Math.min(pageCount - 1, p)));
    const el = document.getElementById("voices");
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 20, behavior: "smooth" });
  };
  const pick = (set: (v: string) => void) => (v: string) => { set(v); setPage(0); };

  const byId = useMemo(() => new Map(voices.map((v) => [v.id, v])), [voices]);
  const profile = profileId != null ? byId.get(profileId) : undefined;
  const [activeVoiceId, activeSampleId] = st.key ? st.key.split(":").map(Number) : [null, null];
  const activeVoice = activeVoiceId != null ? byId.get(activeVoiceId) : undefined;
  const activeSample = activeVoice?.samples.find((s) => s.id === activeSampleId);
  const curDur = st.duration ?? (activeSample?.duration || null);

  const playSample = useCallback((v: Voice, sid: number, src: string, d: number) => toggle(`${v.id}:${sid}`, src, d), [toggle]);
  const quickPlay = (v: Voice) => {
    if (activeVoiceId === v.id && activeSample) { playPause(); return; }
    const s = sortedSamples(v).find((x) => x.audioUrl);
    if (s) playSample(v, s.id ?? 0, mediaUrl(s.audioUrl), s.duration);
  };
  const names = list.map((i) => byId.get(i)?.name).filter(Boolean) as string[];
  const waList = wa(names.length
    ? tr("مرحباً، أرغب بعرض سعر للأصوات التالية: " + names.join("، ") + ".", "Hi, I'd like a quote for these voices: " + names.join(", ") + ".")
    : tr("مرحباً، أبحث عن صوت لمشروعي.", "Hi, I'm looking for a voice for my project."));

  return (
    <div className="vb" dir={dir} lang={lang} style={{ ["--vb-bar-h" as string]: barH + "px" }}>
      <div style={{ position: "relative", overflow: "hidden" }}>
        <div className="vb-wrap vb-top">
          <div className="vb-brand">
            <a href="/" aria-label={tr("كاسيت", "Kaseet")} data-testid="link-home"><img src={LOGO} alt={tr("كاسيت", "Kaseet")} /></a>
            <span>{tr("بنك الأصوات", "Voice bank")}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="vb-tgl" onClick={() => setLang(isEn ? "ar" : "en")} aria-label={isEn ? "التبديل إلى العربية" : "Switch to English"}
              title={isEn ? "العربية" : "English"} lang={isEn ? "ar" : "en"} data-testid="button-lang">
              <span style={{ fontFamily: isEn ? "'Tajawal',sans-serif" : "'Poppins',sans-serif", fontWeight: 700, fontSize: isEn ? 15 : 12.5, lineHeight: 1 }}>{isEn ? "ع" : "EN"}</span>
            </button>
            <button className="vb-tgl" onClick={toggleTheme} aria-label={isLight ? tr("الوضع الغامق", "Dark mode") : tr("الوضع الفاتح", "Light mode")}
              title={isLight ? tr("الوضع الغامق", "Dark mode") : tr("الوضع الفاتح", "Light mode")} data-testid="button-theme">
              {isLight ? <Moon size={17} strokeWidth={2.2} /> : <Sun size={17} strokeWidth={2.2} />}
            </button>
            <button className="vb-pill vb-share-page" onClick={() => share(tr("بنك أصوات كاسيت", "Kaseet Voice bank"))} aria-label={tr("مشاركة الصفحة", "Share this page")} data-testid="button-share-page"><IconShare /><span>{tr("مشاركة", "Share")}</span></button>
            <a href={WA_GENERAL} target="_blank" rel="noreferrer" className="vb-cta" data-testid="link-contact">{tr("تواصل معنا", "Contact us")}</a>
          </div>
        </div>
        <div className="vb-wrap vb-hero">
          <div className="vb-hero-txt" style={{ textAlign: "start" }}>
            <div className="vb-kicker">KASEET · VOICE BANK</div>
            <h1>{tr(
              <>اسمع الأصوات.<br />اختر <span style={{ color: "var(--vb-gold-tx)" }}>صوت</span> مشروعك.<br />استلم تسجيلاً جاهزاً.</>,
              <>Hear the voices.<br />Pick your project's <span style={{ color: "var(--vb-gold-tx)" }}>voice</span>.<br />Get a finished recording.</>,
            )}</h1>
            <p className="vb-mob-p">{tr("أصوات حقيقية من خرّيجي كاسيت لمشروعك.", "Real voices from Kaseet graduates for your project.")}</p>
            <p className="vb-desk-p">{tr("أصوات مدرّبة من خرّيجي كاسيت، لإعلاناتك ووثائقياتك والبودكاست والرد الآلي. صوت بشري حقيقي وراء كلّ تسجيل.", "Trained voices from Kaseet graduates for your ads, documentaries, podcasts and phone systems. A real human voice behind every recording.")}</p>
            <div className="vb-hero-btns">
              <a href="#voices" className="vb-big" data-testid="link-listen">{tr("استمع للأصوات", "Listen to the voices")} <span>{arrow}</span></a>
              <a href={WA_CUSTOM} target="_blank" rel="noreferrer" className="vb-big-o vb-hide-m" data-testid="link-custom-hero">{tr("اطلب صوتاً مخصّصاً", "Request a custom voice")}</a>
            </div>
          </div>
          <div className="vb-hero-img" style={{ position: "relative" }}><img src={HERO} alt={tr("أصوات خرّيجي كاسيت", "Voices of Kaseet graduates")} /></div>
        </div>
      </div>

      <div id="voices" className="vb-wrap vb-filters">
        <div className="vb-search">
          <IconSearch />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={tr("ابحث باسم المعلّق", "Search by voice artist's name")} aria-label={tr("ابحث باسم المعلّق", "Search by voice artist's name")} data-testid="input-search" />
        </div>
        {opts.uses.length > 0 && <div className="vb-chiprow vb-scroll"><Chips label={tr("الاستخدام", "Use")} value={use} opts={opts.uses} onPick={pick(setUse)} /></div>}
        {(opts.genders.length > 0 || opts.dialects.length > 0 || opts.ages.length > 0) && (
          <div className="vb-chiprow vb-scroll">
            <span className="lbl">{tr("الصوت", "Voice")}</span>
            {opts.genders.length > 0 && <Chips value={gender} opts={opts.genders} onPick={pick(setGender)} />}
            {opts.ages.length > 0 && <><span className="vb-sep" /><Chips value={age} opts={opts.ages} onPick={pick(setAge)} allLabel={tr("كل الأعمار", "All ages")} /></>}
            {opts.dialects.length > 0 && <><span className="vb-sep" /><Chips value={dialect} opts={opts.dialects} onPick={pick(setDialect)} allLabel={tr("كل اللهجات", "All dialects")} /></>}
          </div>
        )}
        <div className="vb-count"><b data-testid="text-result-count">{filtered.length}</b> {tr("صوت مطابق", filtered.length === 1 ? "matching voice" : "matching voices")}</div>
      </div>

      <div className="vb-wrap vb-list">
        <div className="vb-grid vb-head">
          <span /><span>{tr("الصوت", "Voice")}</span><span className="vb-wide">{tr("الاستخدام", "Use")}</span><span className="vb-wide">{tr("التسجيلات", "Recordings")}</span><span />
        </div>
        <div className="vb-rows">
          {isLoading && Array.from({ length: 5 }, (_, i) => <div key={i} className="vb-skel" />)}
          {isError && (
            <div className="vb-empty">{tr("تعذّر تحميل الأصوات.", "Couldn't load the voices.")} <button className="vb-pill" style={{ marginInlineStart: 8 }} onClick={() => refetch()} data-testid="button-retry">{tr("إعادة المحاولة", "Try again")}</button></div>
          )}
          {shown.map((v) => {
            const on = activeVoiceId === v.id;
            const inList = list.includes(v.id);
            const count = rec(v.samples.length, isEn);
            const meta = [tv(v.gender, isEn), v.age, tv(v.dialect, isEn), v.tones.join(isEn ? ", " : "، ")].filter(Boolean).join(" · ");
            const metaMobile = [tv(v.type, isEn), tv(v.dialect, isEn), count].filter(Boolean).join(" · ");
            const hasAudio = v.samples.some((s) => s.audioUrl);
            const typeLabel = tv(v.type, isEn);
            return (
              <div key={v.id} className={"vb-grid vb-row" + (on ? " on" : "")} onClick={() => openProfile(v.id)} data-testid={`row-voice-${v.id}`}>
                <button className={"vb-play" + (on ? " on" : "")} disabled={!hasAudio} onClick={(e) => { e.stopPropagation(); quickPlay(v); }} aria-label={tr("تشغيل", "Play")} data-testid={`button-play-${v.id}`}>
                  {on && st.playing ? <IconPause /> : <IconPlay />}
                </button>
                <div className="vb-who">
                  <Cover src={mediaUrl(v.coverUrl)} name={v.name} />
                  <div style={{ minWidth: 0 }}>
                    <div className="vb-name"><span>{v.name}</span>{isNew(v) && <span className="vb-new">{tr("جديد", "New")}</span>}</div>
                    <div className="vb-meta vb-wide" style={{ display: undefined }}>{meta || count}</div>
                    <div className="vb-meta vb-mob">{metaMobile}</div>
                  </div>
                </div>
                <span className="vb-type vb-wide">{typeLabel || "—"}</span>
                <span className="vb-time vb-wide" dir="ltr">{count}</span>
                <div className="vb-acts">
                  <button className="vb-circ vb-share" onClick={(e) => { e.stopPropagation(); share(voiceTitle(v.name), "voice-" + v.id); }} aria-label={tr("مشاركة الصوت", "Share this voice")} data-testid={`button-share-${v.id}`}><IconShare /></button>
                  <button className={"vb-circ" + (inList ? " in" : "")} onClick={(e) => { e.stopPropagation(); toggleList(v.id); }} aria-label={inList ? tr("أزل من القائمة", "Remove from list") : tr("أضف للقائمة", "Add to list")} data-testid={`button-list-${v.id}`}><IconHeart filled={inList} /></button>
                  <a href={wa(tr(
                      "مرحباً، أرغب بطلب صوت " + v.name + (v.type ? " (" + v.type + ")" : "") + " لمشروعي.",
                      "Hi, I'd like to book " + v.name + "'s voice" + (typeLabel ? " (" + typeLabel + ")" : "") + " for my project.",
                    ))} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="vb-ask vb-hide-m" data-testid={`link-order-${v.id}`}>{tr("اطلب", "Book")} <span>{arrow}</span></a>
                </div>
              </div>
            );
          })}
        </div>
        {pageCount > 1 && (
          <div className="vb-pages">
            <button className="vb-circ" style={{ opacity: cur === 0 ? 0.35 : 1 }} onClick={() => goPage(cur - 1)} aria-label={tr("الصفحة السابقة", "Previous page")} data-testid="button-prev-page"><IconChevron dir={isEn ? "l" : "r"} /></button>
            {Array.from({ length: pageCount }, (_, p) => (
              <button key={p} className={"vb-pg" + (p === cur ? " on" : "")} onClick={() => goPage(p)} data-testid={`button-page-${p + 1}`}>{p + 1}</button>
            ))}
            <button className="vb-circ" style={{ opacity: cur === pageCount - 1 ? 0.35 : 1 }} onClick={() => goPage(cur + 1)} aria-label={tr("الصفحة التالية", "Next page")} data-testid="button-next-page"><IconChevron dir={isEn ? "r" : "l"} /></button>
          </div>
        )}
        {!isLoading && !isError && shown.length === 0 && (
          <div className="vb-empty">{tr("لا يوجد صوت مطابق. جرّب تخفيف الفلاتر، أو ", "No matching voices. Try loosening the filters, or ")}<a href={WA_CUSTOM} target="_blank" rel="noreferrer">{tr("اطلب صوتاً مخصّصاً", "request a custom voice")}</a>.</div>
        )}
      </div>

      <div className="vb-wrap vb-custom">
        <div>
          <div style={{ maxWidth: 620 }}>
            <h3>{tr("لم تجد الصوت المناسب؟", "Didn't find the right voice?")}</h3>
            <p>{tr("صف لنا الصوت الذي تبحث عنه، ونرشّح لك أصواتاً من خرّيجينا غير المعروضين هنا.", "Describe the voice you're after and we'll suggest graduates who aren't listed here.")}</p>
          </div>
          <a href={WA_CUSTOM} target="_blank" rel="noreferrer" data-testid="link-custom">{tr("اطلب صوتاً مخصّصاً", "Request a custom voice")} <span>{arrow}</span></a>
        </div>
      </div>

      <div className="vb-wrap vb-how">
        <h2>{tr("كيف نعمل معك", "How we work with you")}</h2>
        <div className="vb-how-g">
          {[
            ["01", tr("ترسل نصّك واختيارك", "Send your script and pick"), tr("الصوت أو الأصوات التي أعجبتك، مع النص والمدّة ومكان النشر.", "The voice or voices you liked, plus the script, length and where it will run.")],
            ["02", tr("نرسل لك عرض السعر", "We send you a quote"), tr("نؤكّد توفّر الصوت، ونتّفق معك على السعر وموعد التسليم.", "We confirm the voice is available and agree the price and delivery date with you.")],
            ["03", tr("تستلم تسجيلاً جاهزاً", "You get a finished recording"), tr("تسجيل في استوديو كاسيت، بإشراف مدرّب ومهندس صوت.", "Recorded at the Kaseet studio, supervised by a coach and a sound engineer.")],
          ].map(([n, t, p]) => (
            <div key={n} className="vb-card"><div className="n">{n}</div><div className="t">{t}</div><p>{p}</p></div>
          ))}
        </div>
      </div>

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
                    <div style={{ width: curDur ? Math.min(100, (st.time / curDur) * 100).toFixed(2) + "%" : "0%" }} />
                  </div>
                </div>
              </>
            ) : (
              <span style={{ fontSize: 15, color: "var(--vb-t3)" }}>{tr("اضغط تشغيل على أيّ صوت لتسمع العيّنة", "Press play on any voice to hear a sample")}</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700, color: "var(--vb-t1b)" }}>
              <IconHeart filled color="#FFC107" />
              <span className="vb-listlbl">{tr("قائمتك:", "Your list:")}</span> <span className="pop" style={{ color: "var(--vb-fg)" }} data-testid="text-list-count">{list.length}</span>
            </div>
            <a href={waList} target="_blank" rel="noreferrer" className={"vb-quote" + (list.length ? " on" : "")} data-testid="link-quote">{tr("اطلب عرض سعر", "Request a quote")} <span>{arrow}</span></a>
          </div>
        </div>
      </div>
    </div>
  );
}
