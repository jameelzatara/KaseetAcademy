import { useMemo, useState } from "react";
import type { Voice } from "@workspace/api-client-react";
import { useLang } from "@/i18n/LanguageContext";
import { IconClose, IconHeart, IconPause, IconPlay, IconShare, Cover } from "./icons";
import { catOf, fmt, mediaUrl, rec, sortedSamples, tv, wa } from "./shared";
import type { PlayerState } from "./useAudioPlayer";
import { clickRatio } from "./useAudioPlayer";

type Props = {
  voice: Voice;
  inList: boolean;
  player: PlayerState;
  onClose: () => void;
  onToggleList: () => void;
  onShare: () => void;
  onPlay: (sampleId: number, src: string, duration: number) => void;
  onSeek: (ratio: number) => void;
};

const ALL = "الكل";

export function VoiceProfile({ voice: v, inList, player, onClose, onToggleList, onShare, onPlay, onSeek }: Props) {
  const { tr, isEn } = useLang();
  const [pcat, setPcat] = useState(ALL);
  const samples = useMemo(() => sortedSamples(v), [v]);
  const cats = useMemo(() => [...new Set(samples.map((s) => catOf(s.category)))], [samples]);
  const items = samples.filter((s) => pcat === ALL || catOf(s.category) === pcat);
  const tags = [v.gender, v.age ? v.age : "", v.dialect].filter(Boolean);
  const playErr = tr("تعذّر تشغيل التسجيل.", "Couldn't play this recording.");
  const orderText = tr("مرحباً، أرغب بطلب صوت " + v.name + " لمشروعي.", "Hi, I'd like to book " + v.name + "'s voice for my project.");

  return (
    <div className="vb-ov" onClick={onClose} data-testid="modal-profile">
      <div className="vb-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={v.name}>
        <div className="vb-mh">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <span className="pop" style={{ fontSize: 12, letterSpacing: ".22em", color: "var(--vb-gold-tx)", fontWeight: 700 }}>VOICE PROFILE</span>
            <button className="vb-x" onClick={onClose} aria-label={tr("إغلاق", "Close")} data-testid="button-close-profile"><IconClose /></button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "flex-start" }}>
            <Cover src={mediaUrl(v.coverUrl)} name={v.name} className="vb-pfimg" />
            <div className="vb-pinfo" style={{ flex: 1, minWidth: 230 }}>
              <div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.2 }} data-testid="text-profile-name">{v.name}</div>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 7 }}>
                {v.type && <span className="vb-tag y">{tv(v.type, isEn)}</span>}
                {v.gender && <span className="vb-tag">{tv(v.gender, isEn)}</span>}
                {v.age && <span className="vb-tag"><span dir="ltr">{v.age}</span> {tr("سنة", "yrs")}</span>}
                {v.dialect && <span className="vb-tag">{tv(v.dialect, isEn)}</span>}
                {!v.type && tags.length === 0 && <span className="vb-tag">{tr("تسجيلات أداء", "Performance recordings")}</span>}
              </div>
              {v.tones.length > 0 && <div style={{ marginTop: 10, fontSize: 15, color: "var(--vb-t3)" }}>{tr("صوت " + v.tones.join(" و"), "Voice: " + v.tones.join(", "))}</div>}
              <div className="vb-pacts" style={{ marginTop: 18, display: "flex", flexWrap: "wrap", gap: 10 }}>
                <a href={wa(orderText)} target="_blank" rel="noreferrer" className="vb-cta" style={{ padding: "12px 22px", gap: 10 }} data-testid="link-profile-whatsapp">{tr("اطلب هذا الصوت", "Book this voice")} <span>{isEn ? "→" : "←"}</span></a>
                <button className={"vb-pbtn" + (inList ? " in" : "")} onClick={onToggleList} data-testid="button-profile-list">
                  <IconHeart size={16} filled={inList} />{inList ? tr("في قائمتك", "In your list") : tr("أضف لقائمتك", "Add to your list")}
                </button>
                <button className="vb-pbtn" onClick={onShare} aria-label={tr("مشاركة هذا الصوت", "Share this voice")} data-testid="button-profile-share"><IconShare />{tr("مشاركة", "Share")}</button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ padding: "6px 26px 26px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
            <span style={{ fontSize: 19, fontWeight: 900 }}>{tr("التسجيلات", "Recordings")}</span>
            <span style={{ fontSize: 14, color: "var(--vb-t4)" }}>{rec(samples.length, isEn)}</span>
          </div>
          {cats.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {[ALL, ...cats].map((c) => (
                <button key={c} className={"vb-cat" + (pcat === c ? " on" : "")} onClick={() => setPcat(c)} data-testid={`button-pcat-${c}`}>
                  {c === ALL ? tr("الكل", "All") : tv(c, isEn)} <span>{c === ALL ? samples.length : samples.filter((s) => catOf(s.category) === c).length}</span>
                </button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {items.length === 0 && <div className="vb-empty" style={{ padding: 30, fontSize: 15 }}>{tr("لا توجد تسجيلات منشورة لهذا الصوت بعد.", "No published recordings for this voice yet.")}</div>}
            {items.map((s, k) => {
              const key = `${v.id}:${s.id}`;
              const on = player.key === key;
              const isPlaying = on && player.playing;
              const total = on && player.duration ? player.duration : s.duration;
              const p = on && total ? player.time / total : 0;
              const bars = Array.from({ length: 24 }, (_, j) => {
                const z = Math.abs(Math.sin((j + 1) * (k + 3) * 0.71) * Math.cos(j * 0.45 + v.id));
                return { h: Math.round(18 + z * 82), f: on && j / 24 <= p };
              });
              return (
                <div key={s.id ?? k} className={"vb-smp" + (on ? " on" : "")} onClick={() => onPlay(s.id ?? k, mediaUrl(s.audioUrl), s.duration)} data-testid={`row-sample-${s.id}`}>
                  <span className="ic">{isPlaying ? <IconPause /> : <IconPlay />}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="tt">{s.title || tr("تسجيل", "Recording")}</div>
                    <div style={{ fontSize: 12, color: on && player.error ? "var(--vb-err)" : "var(--vb-t4)", marginTop: 2 }}>{on && player.error ? playErr : tv(catOf(s.category), isEn)}</div>
                  </div>
                  <div className="vb-bars" onClick={(e) => { if (on) { e.stopPropagation(); onSeek(clickRatio(e)); } }}>
                    {bars.map((b, j) => <span key={j} className={b.f ? "f" : ""} style={{ height: b.h + "%" }} />)}
                  </div>
                  <span className="pop" style={{ fontSize: 13, color: "var(--vb-t3)", textAlign: isEn ? "right" : "left" }} dir="ltr">{fmt(total || null)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
