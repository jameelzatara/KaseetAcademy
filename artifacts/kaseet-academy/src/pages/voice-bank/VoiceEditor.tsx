import { useEffect, useRef, useState } from "react";
import type { Voice, VoiceInput } from "@workspace/api-client-react";
import { DownloadButton } from "./DownloadButton";
import { isStartingDownload } from "./download";
import { IconArrowDown, IconArrowUp, IconClose, IconImage, IconUpload } from "./icons";
import { AGES, CATEGORIES, DIALECTS, fmt, mediaUrl, rec } from "./shared";
import { AUDIO_MAX, IMAGE_MAX, IMAGE_TYPES, uploadMedia } from "./upload";

type SampleForm = {
  uid: string; id?: number; category: string; title: string; duration: number;
  audioUrl: string; fileName?: string; preview?: string; uploading?: number | null; error?: string;
};
type Form = {
  name: string; gender: string; age: string; dialect: string; type: string; tones: string;
  coverUrl: string; coverPreview?: string; coverUploading?: number | null; coverError?: string;
  featured: boolean; published: boolean; title: string; course: string; homeVisible: boolean; homeOrder: string; samples: SampleForm[];
};

let uidN = 0;
const uid = () => "s" + ++uidN;
const fromVoice = (v: Voice | null): Form =>
  v
    ? {
        name: v.name, gender: v.gender || "", age: v.age || "", dialect: v.dialect || "", type: v.type || "",
        tones: (v.tones || []).join("، "), coverUrl: v.coverUrl || "", featured: !!v.featured, published: v.published !== false, title: v.title || "", course: v.course || "", homeVisible: !!v.homeVisible, homeOrder: String(v.homeOrder ?? 100),
        samples: [...v.samples].sort((a, b) => a.sortOrder - b.sortOrder).map((s) => ({ uid: uid(), id: s.id, category: s.category || "", title: s.title || "", duration: s.duration, audioUrl: s.audioUrl })),
      }
    : { name: "", gender: "", age: "", dialect: "", type: "", tones: "", coverUrl: "", featured: false, published: true, title: "", course: "", homeVisible: false, homeOrder: "100", samples: [{ uid: uid(), category: "", title: "", duration: 0, audioUrl: "" }] };

const sig = (f: Form) => JSON.stringify([f.name, f.gender, f.age, f.dialect, f.type, f.tones, f.coverUrl, f.featured, f.published, f.title, f.course, f.homeVisible, f.homeOrder, f.samples.map((s) => [s.id, s.category, s.title, s.audioUrl])]);

type Props = {
  voice: Voice | null;
  saving: boolean;
  serverError: string;
  onSave: (input: VoiceInput) => void;
  onClose: () => void;
};

function Select({ value, onChange, opts, empty, className, style, testId }: { value: string; onChange: (v: string) => void; opts: string[]; empty: string; className?: string; style?: React.CSSProperties; testId: string }) {
  const all = value && !opts.includes(value) ? [value, ...opts] : opts;
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={className} style={style} data-testid={testId}>
      <option value="">{empty}</option>
      {all.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function VoiceEditor({ voice, saving, serverError, onSave, onClose }: Props) {
  const [f, setF] = useState<Form>(() => fromVoice(voice));
  const [error, setError] = useState("");
  const initial = useRef(sig(f));
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const uploading = f.coverUploading != null || f.samples.some((s) => s.uploading != null);
  const dirty = sig(f) !== initial.current;

  const set = (p: Partial<Form>) => { setF((x) => ({ ...x, ...p })); setError(""); };
  const setS = (u: string, p: Partial<SampleForm>) => setF((x) => ({ ...x, samples: x.samples.map((s) => (s.uid === u ? { ...s, ...p } : s)) }));
  const move = (i: number, d: number) => setF((x) => {
    const a = [...x.samples]; const j = i + d; if (j < 0 || j >= a.length) return x;
    [a[i], a[j]] = [a[j], a[i]]; return { ...x, samples: a };
  });

  const tryClose = () => {
    if (uploading) { setError("انتظر حتى يكتمل رفع الملفات قبل الإغلاق."); return; }
    if (dirty && !window.confirm("لديك تعديلات غير محفوظة. هل تريد الإغلاق دون حفظ؟")) return;
    onClose();
  };
  const closeRef = useRef(tryClose); closeRef.current = tryClose;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    const bu = (e: BeforeUnloadEvent) => { if (!isStartingDownload()) e.preventDefault(); };
    window.addEventListener("keydown", k);
    if (dirty || uploading) window.addEventListener("beforeunload", bu);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("beforeunload", bu); };
  }, [dirty, uploading]);

  const pickCover = async (file?: File) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return set({ coverError: "الصورة يجب أن تكون JPEG أو PNG أو WebP." });
    if (file.size > IMAGE_MAX) return set({ coverError: "حجم الصورة أكبر من ١٠ ميغابايت." });
    const preview = URL.createObjectURL(file); urls.current.push(preview);
    set({ coverPreview: preview, coverUploading: 0, coverError: "" });
    try {
      const { objectPath } = await uploadMedia(file, "cover", (p) => setF((x) => ({ ...x, coverUploading: p })));
      setF((x) => ({ ...x, coverUrl: objectPath, coverUploading: null }));
    } catch (e) {
      setF((x) => ({ ...x, coverPreview: undefined, coverUploading: null, coverError: (e as Error).message || "فشل رفع الصورة." }));
    }
  };

  const pickAudio = async (u: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) return setS(u, { error: "الملف ليس ملف صوت صالحاً." });
    if (file.size > AUDIO_MAX) return setS(u, { error: "حجم الملف أكبر من ١٠٠ ميغابايت." });
    const preview = URL.createObjectURL(file); urls.current.push(preview);
    setS(u, { fileName: file.name, uploading: 0, error: "", preview });
    try {
      const { objectPath, duration } = await uploadMedia(file, "audio", (p) => setS(u, { uploading: p }));
      if (duration == null || !(duration > 0)) throw new Error("تعذّر قراءة مدّة الملف. تأكّد أنه ملف صوت سليم.");
      setF((x) => ({ ...x, samples: x.samples.map((s) => (s.uid === u ? { ...s, audioUrl: objectPath, duration, uploading: null, title: s.title || file.name.replace(/\.[^.]+$/, "") } : s)) }));
    } catch (e) {
      setS(u, { uploading: null, preview: undefined, fileName: undefined, error: (e as Error).message || "فشل رفع الملف." });
    }
  };

  const save = () => {
    if (uploading) return setError("انتظر حتى يكتمل رفع الملفات.");
    if (!f.name.trim()) return setError("اكتب اسم المعلّق.");
    const samples = f.samples.filter((s) => s.title.trim() || s.audioUrl);
    if (!samples.length) return setError("أضف تسجيلاً واحداً على الأقل.");
    if (samples.some((s) => !s.title.trim())) return setError("كل تسجيل يحتاج عنواناً.");
    if (samples.some((s) => !s.audioUrl)) return setError("ارفع ملف الصوت لكل تسجيل.");
    const homeOrder = Number(f.homeOrder);
    if (!f.homeOrder.trim() || !Number.isInteger(homeOrder) || homeOrder < 0 || homeOrder > 10000)
      return setError("ترتيب الظهور يجب أن يكون عددًا صحيحًا بين 0 و10000.");
    if (f.title.trim().length > 200 || f.course.trim().length > 160)
      return setError("اختصر السطر الوصفي إلى 200 حرف واسم الدورة إلى 160 حرفًا.");
    onSave({
      name: f.name.trim(), gender: f.gender, age: f.age, dialect: f.dialect, type: f.type,
      tones: f.tones.split(/[،,]/).map((t) => t.trim()).filter(Boolean),
      coverUrl: f.coverUrl, featured: f.featured, published: f.published,
      title: f.title.trim(), course: f.course.trim(), homeVisible: f.homeVisible, homeOrder,
      ...(voice ? { revision: voice.revision } : {}),
      samples: samples.map((s, i) => ({ ...(s.id ? { id: s.id } : {}), category: s.category, title: s.title.trim(), duration: s.duration, audioUrl: s.audioUrl, sortOrder: i })),
    });
  };

  const coverSrc = f.coverPreview || mediaUrl(f.coverUrl);
  const toggleRow = (label: string, hint: string, on: boolean, onClick: () => void, tid: string) => (
    <button onClick={onClick} data-testid={tid} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, cursor: "pointer", border: "1px solid rgba(255,255,255,.12)", background: "#2C374B", color: "#FFFFFF", borderRadius: 14, padding: "14px 16px", textAlign: "right" }}>
      <span style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={{ fontSize: 15, fontWeight: 800 }}>{label}</span><span style={{ fontSize: 12, color: "#8C97AB" }}>{hint}</span></span>
      <span style={{ width: 46, height: 26, borderRadius: 999, background: on ? "#FFC107" : "rgba(255,255,255,.18)", position: "relative", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 3, width: 20, height: 20, borderRadius: "50%", background: "#FFFFFF", right: on ? 23 : 3, transition: "right .15s" }} />
      </span>
    </button>
  );

  return (
    <>
      <div onClick={tryClose} style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(10,14,22,.65)", backdropFilter: "blur(4px)" }} />
      <div className="vba-drawer" role="dialog" aria-modal="true">
        <div style={{ padding: "22px 26px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
          <span style={{ fontSize: 22, fontWeight: 900 }}>{voice ? "تعديل الصوت" : "إضافة صوت جديد"}</span>
          <button onClick={tryClose} aria-label="إغلاق" className="vb-x" style={{ width: 38, height: 38 }} data-testid="button-close-editor"><IconClose /></button>
        </div>

        <div style={{ flex: 1, overflow: "auto", padding: "22px 26px", display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            <label style={{ cursor: "pointer", flexShrink: 0, position: "relative", width: 96, height: 96, borderRadius: 18, overflow: "hidden", border: "1.5px dashed rgba(255,255,255,.3)", background: "#2C374B", display: "grid", placeContent: "center" }}>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { pickCover(e.target.files?.[0]); e.target.value = ""; }} style={{ display: "none" }} disabled={f.coverUploading != null} data-testid="input-cover" />
              {coverSrc ? <img src={coverSrc} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <IconImage />}
              {f.coverUploading != null && <span className="pop" style={{ position: "absolute", inset: 0, background: "rgba(31,40,56,.7)", display: "grid", placeContent: "center", fontSize: 14, fontWeight: 700 }}>{f.coverUploading}%</span>}
            </label>
            <div style={{ fontSize: 14, color: "#AAB5C7", lineHeight: 1.7 }}>
              صورة المعلّق<br />مربّعة، ويفضّل ٨٠٠×٨٠٠ بكسل.
              {f.coverUrl && f.coverUploading == null && <><br /><button onClick={() => set({ coverUrl: "", coverPreview: undefined })} style={{ background: "none", border: "none", color: "#FF8A80", cursor: "pointer", padding: 0, fontSize: 13, fontWeight: 700 }} data-testid="button-remove-cover">إزالة الصورة</button></>}
              {f.coverError && <><br /><span style={{ color: "#FF8A80", fontWeight: 700 }}>{f.coverError}</span></>}
            </div>
          </div>

          <label className="vba-field">
            <span className="vba-lbl">الاسم</span>
            <input className="vba-input" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="مثال: سارة الخطيب" data-testid="input-name" />
          </label>

          <div className="vba-field">
            <span className="vba-lbl">الجنس</span>
            <div style={{ display: "flex", gap: 8 }}>
              {[["أنثى", "أنثى"], ["ذكر", "ذكر"], ["", "غير محدد"]].map(([g, l]) => (
                <button key={l} onClick={() => set({ gender: g })} data-testid={`button-gender-${l}`} style={{ flex: 1, cursor: "pointer", border: "1px solid " + (f.gender === g ? "#FFFFFF" : "rgba(255,255,255,.2)"), background: f.gender === g ? "#FFFFFF" : "transparent", color: f.gender === g ? "#1F2838" : "#FFFFFF", fontSize: 15, fontWeight: 800, padding: 11, borderRadius: 12 }}>{l}</button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 14 }}>
            <label className="vba-field"><span className="vba-lbl">الاستخدام الأساسي</span><Select className="vba-sel" value={f.type} onChange={(v) => set({ type: v })} opts={CATEGORIES} empty="غير محدد" testId="select-type" /></label>
            <label className="vba-field"><span className="vba-lbl">الفئة العمرية</span><Select className="vba-sel" value={f.age} onChange={(v) => set({ age: v })} opts={AGES} empty="غير محددة" testId="select-age" /></label>
            <label className="vba-field"><span className="vba-lbl">اللهجة</span><Select className="vba-sel" value={f.dialect} onChange={(v) => set({ dialect: v })} opts={DIALECTS} empty="غير محددة" testId="select-dialect" /></label>
          </div>

          <label className="vba-field">
            <span className="vba-lbl">طابع الصوت</span>
            <input className="vba-input" value={f.tones} onChange={(e) => set({ tones: e.target.value })} placeholder="مثال: دافئ، واثق" data-testid="input-tones" />
            <span style={{ fontSize: 12, color: "#8C97AB" }}>افصل بين الكلمات بفاصلة.</span>
          </label>

          {toggleRow("تثبيت في أعلى الجدول", "يظهر قبل الأصوات الجديدة.", f.featured, () => set({ featured: !f.featured }), "toggle-featured")}
          {toggleRow("منشور في صفحة العملاء", "أوقفه لإخفاء الصوت دون حذفه.", f.published, () => set({ published: !f.published }), "toggle-published")}

          <label className="vba-field">
            <span className="vba-lbl">السطر الوصفي (الصفحة الرئيسية)</span>
            <input className="vba-input" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="مثال: وضوحٌ يجعلك تُصغي" data-testid="input-home-title" />
          </label>
          <label className="vba-field">
            <span className="vba-lbl">الدورة</span>
            <input className="vba-input" value={f.course} onChange={(e) => set({ course: e.target.value })} placeholder="مثال: أساسيات التعليق الصوتي" data-testid="input-course" />
          </label>
          {toggleRow("يظهر في الصفحة الرئيسية", "يعرض القسم أول ٤ خرّيجين مفعّلين حسب الترتيب.", f.homeVisible, () => set({ homeVisible: !f.homeVisible }), "toggle-home-visible")}
          {f.homeVisible && !f.published && <p role="status" style={{ margin: 0, color: "#FFC107", fontSize: 13 }}>هذا الصوت مخفي؛ فعّل نشره أيضًا حتى يظهر في الصفحة الرئيسية.</p>}
          <label className="vba-field">
            <span className="vba-lbl">ترتيب الظهور في الرئيسية</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button type="button" className="vba-ib" onClick={() => set({ homeOrder: String(Math.max(0, (Number(f.homeOrder) || 0) - 1)) })} aria-label="تقديم" data-testid="button-home-order-up"><IconArrowUp /></button>
              <input className="vba-input pop" type="number" min={0} value={f.homeOrder} onChange={(e) => set({ homeOrder: e.target.value })} style={{ width: 100, textAlign: "center" }} dir="ltr" data-testid="input-home-order" />
              <button type="button" className="vba-ib" onClick={() => set({ homeOrder: String((Number(f.homeOrder) || 0) + 1) })} aria-label="تأخير" data-testid="button-home-order-down"><IconArrowDown /></button>
              <span style={{ fontSize: 12, color: "#8C97AB" }}>الأصغر يظهر أولاً.</span>
            </div>
          </label>
          {voice && <span style={{ fontSize: 13, color: "#AAB5C7" }} data-testid="text-editor-playcount">مرات التشغيل من الصفحة الرئيسية: <b className="pop" style={{ color: "#FFC107" }}>{voice.playCount ?? 0}</b></span>}

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", paddingBottom: 10, borderBottom: "1px solid rgba(255,255,255,.08)" }}>
              <span style={{ fontSize: 18, fontWeight: 900 }}>التسجيلات</span>
              <span style={{ fontSize: 13, color: "#8C97AB" }}>{rec(f.samples.length)}</span>
            </div>
            {f.samples.map((s, i) => {
              const ok = !!s.audioUrl;
              const busy = s.uploading != null;
              return (
                <div key={s.uid} className="vba-smp" data-testid={`card-sample-${i}`}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Select value={s.category} onChange={(v) => setS(s.uid, { category: v })} opts={CATEGORIES} empty="غير مصنّف" style={{ flex: "0 0 130px" }} testId={`select-sample-cat-${i}`} />
                    <input type="text" value={s.title} onChange={(e) => setS(s.uid, { title: e.target.value })} placeholder="عنوان التسجيل" style={{ flex: 1, minWidth: 120, padding: "10px 12px", fontSize: 15 }} data-testid={`input-sample-title-${i}`} />
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="vba-ib" onClick={() => move(i, -1)} disabled={i === 0} aria-label="تحريك للأعلى" data-testid={`button-sample-up-${i}`}><IconArrowUp /></button>
                      <button className="vba-ib" onClick={() => move(i, 1)} disabled={i === f.samples.length - 1} aria-label="تحريك للأسفل" data-testid={`button-sample-down-${i}`}><IconArrowDown /></button>
                      <button className="vba-ib d" disabled={busy} onClick={() => setF((x) => ({ ...x, samples: x.samples.filter((y) => y.uid !== s.uid) }))} aria-label="حذف التسجيل" data-testid={`button-sample-remove-${i}`}><IconClose /></button>
                    </div>
                  </div>
                  <label className={"vba-drop" + (ok ? " ok" : "")} style={{ cursor: busy ? "default" : "pointer" }}>
                    <input type="file" accept="audio/*" disabled={busy} onChange={(e) => { pickAudio(s.uid, e.target.files?.[0]); e.target.value = ""; }} style={{ display: "none" }} data-testid={`input-sample-file-${i}`} />
                    <span style={{ width: 32, height: 32, borderRadius: "50%", background: ok ? "#FFC107" : "rgba(255,255,255,.1)", color: ok ? "#1F2838" : "#FFFFFF", display: "grid", placeContent: "center", flexShrink: 0 }}><IconUpload /></span>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: ok ? "#FFFFFF" : "#AAB5C7", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {busy ? "جارٍ الرفع… " + s.uploading + "%" : s.fileName ? s.fileName : ok ? "ملف مرفوع — اضغط للاستبدال" : "ارفع ملف الصوت (MP3 أو WAV)"}
                    </span>
                    <span className="pop" style={{ fontSize: 13, color: "#AAB5C7" }} dir="ltr">{ok && s.duration ? fmt(s.duration) : ""}</span>
                  </label>
                  {busy && <div className="vba-progress"><div style={{ width: (s.uploading || 0) + "%" }} /></div>}
                  {s.error && <span style={{ fontSize: 13, fontWeight: 700, color: "#FF8A80" }}>{s.error}</span>}
                  {ok && !busy && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <audio controls preload="metadata" src={s.preview || mediaUrl(s.audioUrl)} style={{ flex: 1, minWidth: 0, height: 36 }} />
                      {/* A just-picked file is not saved yet, and it is already on this computer. */}
                      {s.id && !s.preview && <DownloadButton sampleId={s.id} label={`تحميل ${s.title || "التسجيل"}`} onError={(m) => setS(s.uid, { error: m })} testId={`button-sample-download-${i}`} />}
                    </div>
                  )}
                </div>
              );
            })}
            <button onClick={() => set({ samples: [...f.samples, { uid: uid(), category: f.type, title: "", duration: 0, audioUrl: "" }] })} data-testid="button-add-sample" style={{ cursor: "pointer", border: "1.5px dashed rgba(255,193,7,.5)", background: "transparent", color: "#FFC107", fontSize: 15, fontWeight: 800, padding: 13, borderRadius: 14 }}>+ إضافة تسجيل</button>
          </div>
        </div>

        <div style={{ padding: "16px 26px", borderTop: "1px solid rgba(255,255,255,.08)", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button onClick={save} disabled={saving || uploading} className="vb-cta" style={{ fontSize: 16, padding: "13px 30px", opacity: saving || uploading ? 0.5 : 1 }} data-testid="button-save">
            {saving ? "جارٍ الحفظ…" : voice ? "حفظ التعديلات" : "إضافة الصوت"}
          </button>
          <button onClick={tryClose} disabled={uploading} style={{ cursor: "pointer", border: "1px solid rgba(255,255,255,.22)", background: "transparent", color: "#FFFFFF", fontSize: 15, fontWeight: 800, padding: "12px 22px", borderRadius: 999, opacity: uploading ? 0.5 : 1 }} data-testid="button-cancel">إلغاء</button>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#FF8A80" }} role="alert" data-testid="text-editor-error">{error || serverError}</span>
        </div>
      </div>
    </>
  );
}
