import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useListVoices, type Voice } from "@workspace/api-client-react";
import "./voice-bank.css";
import { Cover, IconChevron, IconHeart, IconPause, IconPlay, IconSearch, IconShare } from "./icons";
import { HERO, LOGO, PER_PAGE, SHARE_BASE, catOf, fmt, isNew, mediaUrl, rec, sortVoices, sortedSamples, wa } from "./shared";
import { useAudioPlayer, clickRatio } from "./useAudioPlayer";
import { VoiceProfile } from "./VoiceProfile";

const LS_KEY = "kaseet-voice-shortlist";
const ALL = "الكل";
const WA_GENERAL = wa("مرحباً، أبحث عن صوت لمشروعي.");
const WA_CUSTOM = wa("مرحباً، أبحث عن صوت مخصّص لمشروعي. المواصفات: ");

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
  return (
    <>
      {label && <span className="lbl">{label}</span>}
      {[ALL, ...opts].map((o) => (
        <button key={o} className={"vb-chip" + (value === o ? " on" : "")} onClick={() => onPick(o)} data-testid={`chip-${o}`}>
          {o === ALL && allLabel ? allLabel : o}
        </button>
      ))}
    </>
  );
}

export default function VoicesPage() {
  const { data, isLoading, isError, refetch } = useListVoices();
  const voices = useMemo(() => (data?.voices ?? []).filter((v) => v.published !== false), [data]);
  const { st, toggle, playPause, seek } = useAudioPlayer();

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
  useEffect(() => { document.title = "بنك أصوات كاسيت — اسمع واختر صوت مشروعك"; }, []);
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
    const done = () => flash("تم نسخ الرابط");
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
    return sortVoices(voices.filter((v) =>
      (!query || v.name.includes(query)) &&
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
  const waList = wa(names.length ? "مرحباً، أرغب بعرض سعر للأصوات التالية: " + names.join("، ") + "." : "مرحباً، أبحث عن صوت لمشروعي.");

  return (
    <div className="vb" dir="rtl" lang="ar" style={{ ["--vb-bar-h" as string]: barH + "px" }}>
      <div style={{ position: "relative", overflow: "hidden" }}>
        <div className="vb-wrap vb-top">
          <div className="vb-brand">
            <a href="/" aria-label="كاسيت" data-testid="link-home"><img src={LOGO} alt="كاسيت" /></a>
            <span>بنك الأصوات</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="vb-pill vb-share-page" onClick={() => share("بنك أصوات كاسيت")} aria-label="مشاركة الصفحة" data-testid="button-share-page"><IconShare /><span>مشاركة</span></button>
            <a href={WA_GENERAL} target="_blank" rel="noreferrer" className="vb-cta" data-testid="link-contact">تواصل معنا</a>
          </div>
        </div>
        <div className="vb-wrap vb-hero">
          <div className="vb-hero-txt" style={{ textAlign: "right" }}>
            <div className="vb-kicker">KASEET · VOICE BANK</div>
            <h1>اسمع الأصوات.<br />اختر <span style={{ color: "#FFC107" }}>صوت</span> مشروعك.<br />استلم تسجيلاً جاهزاً.</h1>
            <p className="vb-mob-p">أصوات حقيقية من خرّيجي كاسيت لمشروعك.</p>
            <p className="vb-desk-p">أصوات مدرّبة من خرّيجي كاسيت، لإعلاناتك ووثائقياتك والبودكاست والرد الآلي. صوت بشري حقيقي وراء كلّ تسجيل.</p>
            <div className="vb-hero-btns">
              <a href="#voices" className="vb-big" data-testid="link-listen">استمع للأصوات <span>←</span></a>
              <a href={WA_CUSTOM} target="_blank" rel="noreferrer" className="vb-big-o vb-hide-m" data-testid="link-custom-hero">اطلب صوتاً مخصّصاً</a>
            </div>
          </div>
          <div className="vb-hero-img" style={{ position: "relative" }}><img src={HERO} alt="أصوات خرّيجي كاسيت" /></div>
        </div>
      </div>

      <div id="voices" className="vb-wrap vb-filters">
        <div className="vb-search">
          <IconSearch />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="ابحث باسم المعلّق" data-testid="input-search" />
        </div>
        {opts.uses.length > 0 && <div className="vb-chiprow vb-scroll"><Chips label="الاستخدام" value={use} opts={opts.uses} onPick={pick(setUse)} /></div>}
        {(opts.genders.length > 0 || opts.dialects.length > 0 || opts.ages.length > 0) && (
          <div className="vb-chiprow vb-scroll">
            <span className="lbl">الصوت</span>
            {opts.genders.length > 0 && <Chips value={gender} opts={opts.genders} onPick={pick(setGender)} />}
            {opts.ages.length > 0 && <><span className="vb-sep" /><Chips value={age} opts={opts.ages} onPick={pick(setAge)} allLabel="كل الأعمار" /></>}
            {opts.dialects.length > 0 && <><span className="vb-sep" /><Chips value={dialect} opts={opts.dialects} onPick={pick(setDialect)} allLabel="كل اللهجات" /></>}
          </div>
        )}
        <div className="vb-count"><b data-testid="text-result-count">{filtered.length}</b> صوت مطابق</div>
      </div>

      <div className="vb-wrap vb-list">
        <div className="vb-grid vb-head">
          <span /><span>الصوت</span><span className="vb-wide">الاستخدام</span><span className="vb-wide">التسجيلات</span><span />
        </div>
        <div className="vb-rows">
          {isLoading && Array.from({ length: 5 }, (_, i) => <div key={i} className="vb-skel" />)}
          {isError && (
            <div className="vb-empty">تعذّر تحميل الأصوات. <button className="vb-pill" style={{ marginRight: 8 }} onClick={() => refetch()} data-testid="button-retry">إعادة المحاولة</button></div>
          )}
          {shown.map((v) => {
            const on = activeVoiceId === v.id;
            const inList = list.includes(v.id);
            const count = rec(v.samples.length);
            const meta = [v.gender, v.age, v.dialect, v.tones.join("، ")].filter(Boolean).join(" · ");
            const metaMobile = [v.type, v.dialect, count].filter(Boolean).join(" · ");
            const hasAudio = v.samples.some((s) => s.audioUrl);
            return (
              <div key={v.id} className={"vb-grid vb-row" + (on ? " on" : "")} onClick={() => openProfile(v.id)} data-testid={`row-voice-${v.id}`}>
                <button className={"vb-play" + (on ? " on" : "")} disabled={!hasAudio} onClick={(e) => { e.stopPropagation(); quickPlay(v); }} aria-label="تشغيل" data-testid={`button-play-${v.id}`}>
                  {on && st.playing ? <IconPause /> : <IconPlay />}
                </button>
                <div className="vb-who">
                  <Cover src={mediaUrl(v.coverUrl)} name={v.name} />
                  <div style={{ minWidth: 0 }}>
                    <div className="vb-name"><span>{v.name}</span>{isNew(v) && <span className="vb-new">جديد</span>}</div>
                    <div className="vb-meta vb-wide" style={{ display: undefined }}>{meta || count}</div>
                    <div className="vb-meta vb-mob">{metaMobile}</div>
                  </div>
                </div>
                <span className="vb-type vb-wide">{v.type || "—"}</span>
                <span className="vb-time vb-wide" dir="ltr">{count}</span>
                <div className="vb-acts">
                  <button className="vb-circ vb-share" onClick={(e) => { e.stopPropagation(); share("صوت " + v.name + " — كاسيت", "voice-" + v.id); }} aria-label="مشاركة الصوت" data-testid={`button-share-${v.id}`}><IconShare /></button>
                  <button className={"vb-circ" + (inList ? " in" : "")} onClick={(e) => { e.stopPropagation(); toggleList(v.id); }} aria-label="أضف للقائمة" data-testid={`button-list-${v.id}`}><IconHeart filled={inList} /></button>
                  <a href={wa("مرحباً، أرغب بطلب صوت " + v.name + (v.type ? " (" + v.type + ")" : "") + " لمشروعي.")} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="vb-ask vb-hide-m" data-testid={`link-order-${v.id}`}>اطلب <span>←</span></a>
                </div>
              </div>
            );
          })}
        </div>
        {pageCount > 1 && (
          <div className="vb-pages">
            <button className="vb-circ" style={{ opacity: cur === 0 ? 0.35 : 1 }} onClick={() => goPage(cur - 1)} aria-label="الصفحة السابقة" data-testid="button-prev-page"><IconChevron dir="r" /></button>
            {Array.from({ length: pageCount }, (_, p) => (
              <button key={p} className={"vb-pg" + (p === cur ? " on" : "")} onClick={() => goPage(p)} data-testid={`button-page-${p + 1}`}>{p + 1}</button>
            ))}
            <button className="vb-circ" style={{ opacity: cur === pageCount - 1 ? 0.35 : 1 }} onClick={() => goPage(cur + 1)} aria-label="الصفحة التالية" data-testid="button-next-page"><IconChevron dir="l" /></button>
          </div>
        )}
        {!isLoading && !isError && shown.length === 0 && (
          <div className="vb-empty">لا يوجد صوت مطابق. جرّب تخفيف الفلاتر، أو <a href={WA_CUSTOM} target="_blank" rel="noreferrer">اطلب صوتاً مخصّصاً</a>.</div>
        )}
      </div>

      <div className="vb-wrap vb-custom">
        <div>
          <div style={{ maxWidth: 620 }}>
            <h3>لم تجد الصوت المناسب؟</h3>
            <p>صف لنا الصوت الذي تبحث عنه، ونرشّح لك أصواتاً من خرّيجينا غير المعروضين هنا.</p>
          </div>
          <a href={WA_CUSTOM} target="_blank" rel="noreferrer" data-testid="link-custom">اطلب صوتاً مخصّصاً <span>←</span></a>
        </div>
      </div>

      <div className="vb-wrap vb-how">
        <h2>كيف نعمل معك</h2>
        <div className="vb-how-g">
          {[
            ["01", "ترسل نصّك واختيارك", "الصوت أو الأصوات التي أعجبتك، مع النص والمدّة ومكان النشر."],
            ["02", "نرسل لك عرض السعر", "نؤكّد توفّر الصوت، ونتّفق معك على السعر وموعد التسليم."],
            ["03", "تستلم تسجيلاً جاهزاً", "تسجيل في استوديو كاسيت، بإشراف مدرّب ومهندس صوت."],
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
          onShare={() => share("صوت " + profile.name + " — كاسيت", "voice-" + profile.id)}
          onPlay={(sid, src, d) => playSample(profile, sid, src, d)}
          onSeek={seek}
        />
      )}

      {toast && <div className="vb-toast" data-testid="status-toast">{toast}</div>}

      <div className="vb-bar" ref={barRef}>
        <div className="vb-wrap">
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: "1 1 320px" }}>
            {activeVoice && activeSample ? (
              <>
                <button className="vb-bplay" onClick={playPause} aria-label={st.playing ? "إيقاف مؤقت" : "تشغيل"} data-testid="button-player-toggle">
                  {st.playing ? <IconPause size={16} /> : <IconPlay size={16} />}
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontSize: 16, fontWeight: 800, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} data-testid="text-now-playing">
                      {activeVoice.name} <span style={{ fontWeight: 600, color: st.error ? "#FF8A80" : "#AAB5C7", fontSize: 14 }}>· {st.error || activeSample.title}</span>
                    </span>
                    <span className="pop" style={{ fontSize: 12, color: "#AAB5C7", flexShrink: 0 }} dir="ltr">{fmt(st.time)} / {fmt(curDur)}</span>
                  </div>
                  <div className="vb-prog" onClick={(e) => seek(clickRatio(e))} data-testid="bar-progress">
                    <div style={{ width: curDur ? Math.min(100, (st.time / curDur) * 100).toFixed(2) + "%" : "0%" }} />
                  </div>
                </div>
              </>
            ) : (
              <span style={{ fontSize: 15, color: "#AAB5C7" }}>اضغط تشغيل على أيّ صوت لتسمع العيّنة</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700, color: "#DCE3ED" }}>
              <IconHeart filled color="#FFC107" />
              <span className="vb-listlbl">قائمتك:</span> <span className="pop" style={{ color: "#FFFFFF" }} data-testid="text-list-count">{list.length}</span>
            </div>
            <a href={waList} target="_blank" rel="noreferrer" className={"vb-quote" + (list.length ? " on" : "")} data-testid="link-quote">اطلب عرض سعر <span>←</span></a>
          </div>
        </div>
      </div>
    </div>
  );
}
