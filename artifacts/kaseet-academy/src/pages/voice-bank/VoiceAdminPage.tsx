import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListManagedVoices, useCreateVoice, useUpdateVoice, useDeleteVoice,
  getListManagedVoicesQueryKey, getListVoicesQueryKey, type Voice, type VoiceInput,
} from "@workspace/api-client-react";
import { ChevronDown, Download } from "lucide-react";
import "./voice-bank.css";
import { Cover, IconPlus, IconSearch, IconStar, IconTrash } from "./icons";
import { LOGO, errMsg, fmt, isNew, jsonFetch, mediaUrl, rec, sortVoices, sortedSamples } from "./shared";
import { AdminLogin } from "./AdminLogin";
import { DownloadButton } from "./DownloadButton";
import { VoiceEditor } from "./VoiceEditor";

const toInput = (v: Voice, patch: Partial<VoiceInput> = {}): VoiceInput => ({
  name: v.name, gender: v.gender, age: v.age, dialect: v.dialect, type: v.type, tones: v.tones,
  coverUrl: v.coverUrl, featured: v.featured, published: v.published, title: v.title, course: v.course, homeVisible: v.homeVisible, homeOrder: v.homeOrder, revision: v.revision, samples: v.samples, ...patch,
});

function Manager({ onLogout }: { onLogout: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading, isError, error: loadErr, refetch } = useListManagedVoices();
  const visibleHomeIds = new Set((data?.voices ?? [])
    .filter(v => v.published && v.homeVisible)
    .sort((a, b) => a.homeOrder - b.homeOrder || a.id - b.id)
    .slice(0, 4).map(v => v.id));
  const createM = useCreateVoice();
  const updateM = useUpdateVoice();
  const deleteM = useDeleteVoice();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ voice: Voice | null } | null>(null);
  const [serverError, setServerError] = useState("");
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [openDl, setOpenDl] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const tt = useRef<number | undefined>(undefined); const dt = useRef<number | undefined>(undefined);

  useEffect(() => { document.title = "لوحة تحكم الأصوات — كاسيت"; }, []);
  useEffect(() => { if ((loadErr as { status?: number } | null)?.status === 403 || (loadErr as { status?: number } | null)?.status === 401) onLogout(); }, [loadErr, onLogout]);

  const flash = (t: string) => { setToast(t); window.clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(null), 2200); };
  const refresh = () => {
    qc.invalidateQueries({ queryKey: getListManagedVoicesQueryKey() });
    qc.invalidateQueries({ queryKey: getListVoicesQueryKey() });
  };
  const failMsg = (e: unknown) => ((e as { status?: number }).status === 409 ? "تم تعديل هذا الصوت من مكان آخر. أعد فتحه لتحميل آخر نسخة." : errMsg(e, "تعذّر الحفظ."));

  const voices = data?.voices ?? [];
  const rows = useMemo(() => sortVoices(voices.filter((v) => !q.trim() || v.name.includes(q.trim()))), [voices, q]);

  const save = (input: VoiceInput) => {
    setServerError("");
    const v = editing?.voice;
    const opts = {
      onSuccess: () => { setEditing(null); refresh(); void refetch(); flash(v ? "تم حفظ التعديلات" : "تمت إضافة الصوت"); },
      onError: (e: unknown) => { setServerError(failMsg(e)); if ((e as { status?: number }).status === 409) refresh(); },
    };
    if (v) updateM.mutate({ id: v.id, data: input }, opts); else createM.mutate({ data: input }, opts);
  };
  const toggleFeatured = (v: Voice) =>
    updateM.mutate({ id: v.id, data: toInput(v, { featured: !v.featured }) }, {
      onSuccess: () => { refresh(); flash(v.featured ? "أُلغي التثبيت" : "تم التثبيت"); },
      onError: (e) => { refresh(); flash(failMsg(e)); },
    });
  const remove = (v: Voice) => {
    if (confirmDel !== v.id) { setConfirmDel(v.id); window.clearTimeout(dt.current); dt.current = window.setTimeout(() => setConfirmDel(null), 3000); return; }
    setConfirmDel(null);
    deleteM.mutate({ id: v.id }, { onSuccess: () => { refresh(); flash("تم حذف الصوت"); }, onError: (e) => flash(errMsg(e, "تعذّر الحذف.")) });
  };
  const logout = async () => { try { await jsonFetch("/api/admin/voices/logout", { method: "POST" }); } catch { /* ignore */ } onLogout(); };

  return (
    <div className="vb vba" dir="rtl" lang="ar">
      <div style={{ borderBottom: "1px solid rgba(255,255,255,.08)" }}>
        <div className="vba-wrap vba-pad" style={{ padding: "20px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div className="vb-brand"><img src={LOGO} alt="كاسيت" style={{ height: 40 }} /><span>لوحة التحكم</span></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a href={`${import.meta.env.BASE_URL}#graduation-projects`} target="_blank" rel="noreferrer" className="vb-pill" data-testid="link-home-projects">معاينة القسم في الرئيسية</a>
            <a href="/student-work" target="_blank" rel="noreferrer" className="vb-pill" data-testid="link-public">عرض صفحة أعمال الطلاب <span>←</span></a>
            <button className="vb-pill" onClick={logout} data-testid="button-logout">خروج</button>
          </div>
        </div>
      </div>

      <div className="vba-wrap vba-pad" style={{ padding: "36px 28px 0" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div className="pop" style={{ fontSize: 12, letterSpacing: ".22em", color: "#FFC107", fontWeight: 700 }}>STUDENT WORK</div>
            <h1 style={{ margin: "6px 0 0", fontSize: 36, fontWeight: 900, lineHeight: 1.2 }}>الأصوات <span className="pop" style={{ fontSize: 20, fontWeight: 600, color: "#8C97AB" }} data-testid="text-total">{voices.length}</span></h1>
          </div>
          <button className="vb-cta" onClick={() => { setServerError(""); setEditing({ voice: null }); }} style={{ fontSize: 16, padding: "14px 26px", gap: 10 }} data-testid="button-add-voice"><IconPlus />إضافة صوت</button>
        </div>

        <div className="vb-search" style={{ marginTop: 24 }}>
          <IconSearch />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المعلّق" style={{ borderColor: "rgba(255,255,255,.12)" }} data-testid="input-admin-search" />
        </div>

        <div className="vba-table">
          <div className="vba-grid vba-wide" style={{ padding: "10px 14px", fontSize: 13, fontWeight: 700, color: "#8C97AB", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
            <span /><span>الصوت</span><span>الاستخدام</span><span>التسجيلات</span><span>تاريخ الإضافة</span><span />
          </div>
          {isLoading && Array.from({ length: 4 }, (_, i) => <div key={i} className="vb-skel" style={{ margin: 8 }} />)}
          {isError && <div style={{ padding: "48px 20px", textAlign: "center", color: "#AAB5C7" }}>تعذّر تحميل الأصوات. <button className="vba-sm" onClick={() => refetch()} data-testid="button-admin-retry">إعادة المحاولة</button></div>}
          {rows.map((v) => {
            const del = confirmDel === v.id;
            const metaWide = [v.gender, v.age, v.dialect].filter(Boolean).join(" · ") || "بيانات غير مكتملة";
            const metaMob = [v.type, v.dialect, rec(v.samples.length)].filter(Boolean).join(" · ");
            return (
              <div key={v.id} className="vba-grid vba-row" data-testid={`row-admin-voice-${v.id}`}>
                <Cover src={mediaUrl(v.coverUrl)} name={v.name} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", fontSize: 17, fontWeight: 800 }}>
                    <span>{v.name}</span>
                    {v.featured && <span className="vba-pin">مثبّت</span>}
                    {isNew(v) && <span className="vb-new">جديد</span>}
                    {v.homeVisible && <span className="vba-pin" data-testid={`status-home-${v.id}`}>{visibleHomeIds.has(v.id) ? "ظاهر في الرئيسية" : v.published ? "بانتظار دور في الرئيسية" : "الرئيسية معطّلة: الصوت مخفي"} · {v.homeOrder}</span>}
                    {v.published === false && <span className="vba-pin" style={{ color: "#AAB5C7", borderColor: "rgba(255,255,255,.25)" }}>مخفي</span>}
                  </div>
                  <div style={{ fontSize: 13, color: "#AAB5C7", marginTop: 2 }}>
                    <span className="vba-wide">{metaWide}</span>
                    <span className="vba-mobmeta">{metaMob}</span>
                    <span style={{ marginInlineStart: 8, color: "#FFC107" }} data-testid={`text-playcount-${v.id}`}>· {v.playCount ?? 0} تشغيل</span>
                  </div>
                </div>
                <span className="vba-wide" style={{ fontSize: 14, color: "#DCE3ED" }}>{v.type || "—"}</span>
                <span className="vba-wide" style={{ fontSize: 14, color: "#DCE3ED" }}>{rec(v.samples.length)}</span>
                <span className="vba-wide pop" style={{ fontSize: 14, color: "#AAB5C7", textAlign: "right" }} dir="ltr">{v.added.slice(0, 10)}</span>
                <div className="vb-acts" style={{ gap: 8 }}>
                  <button onClick={() => toggleFeatured(v)} aria-label="تثبيت" title="تثبيت في الأعلى" data-testid={`button-feature-${v.id}`} style={{ width: 40, height: 40, borderRadius: "50%", cursor: "pointer", border: "1px solid " + (v.featured ? "rgba(255,193,7,.5)" : "rgba(255,255,255,.22)"), background: "transparent", color: v.featured ? "#FFC107" : "#AAB5C7", display: "grid", placeContent: "center", padding: 0 }}><IconStar filled={v.featured} /></button>
                  {v.samples.length === 1 && <DownloadButton sampleId={v.samples[0].id!} label={`تحميل صوت ${v.name}`} onError={flash} testId={`button-download-${v.id}`} />}
                  {v.samples.length > 1 && (
                    <button type="button" className={"vba-dl" + (openDl === v.id ? " on" : "")} onClick={() => setOpenDl(openDl === v.id ? null : v.id)} aria-expanded={openDl === v.id} aria-label={`تحميل تسجيلات ${v.name}`} title="تحميل التسجيلات" data-testid={`button-download-${v.id}`}><Download size={16} aria-hidden /><ChevronDown size={12} aria-hidden /></button>
                  )}
                  <button className="vba-sm" onClick={() => { setServerError(""); setEditing({ voice: v }); }} data-testid={`button-edit-${v.id}`}>تعديل</button>
                  <button className={"vba-del" + (del ? " c" : "")} onClick={() => remove(v)} aria-label="حذف" data-testid={`button-delete-${v.id}`}><IconTrash />{del ? "تأكيد الحذف" : ""}</button>
                </div>
                {openDl === v.id && v.samples.length > 1 && (
                  <div className="vba-dls" data-testid={`list-download-${v.id}`}>
                    {sortedSamples(v).map((s) => (
                      <DownloadButton key={s.id} sampleId={s.id!} className="vba-dlrow" label={`تحميل ${s.title}`} onError={flash} testId={`button-download-sample-${s.id}`}>
                        <span className="t">{s.title}</span>
                        <span className="pop" dir="ltr">{fmt(s.duration)}</span>
                      </DownloadButton>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {!isLoading && !isError && rows.length === 0 && (
            <div style={{ padding: "48px 20px", textAlign: "center", color: "#AAB5C7", fontSize: 16 }}>{voices.length ? "لا توجد أصوات مطابقة." : "لا توجد أصوات بعد. ابدأ بإضافة أول صوت."}</div>
          )}
        </div>
        <p style={{ margin: "16px 4px 0 0", fontSize: 13, color: "#8C97AB", lineHeight: 1.8 }}>الترتيب في صفحة العملاء: المثبّت أولاً، ثم الجديد (آخر ٣٠ يوماً)، ثم الباقي من الأحدث للأقدم.</p>
      </div>

      {editing && (
        <VoiceEditor
          key={editing.voice?.id ?? "new"}
          voice={editing.voice}
          saving={createM.isPending || updateM.isPending}
          serverError={serverError}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
      {toast && <div className="vba-toast" data-testid="status-admin-toast">{toast}</div>}
    </div>
  );
}

export default function VoiceAdminPage() {
  const [auth, setAuth] = useState<"checking" | "in" | "out">("checking");
  const qc = useQueryClient();
  useEffect(() => {
    let alive = true;
    jsonFetch<{ authenticated?: boolean }>("/api/admin/voices/session")
      .then((r) => alive && setAuth(r?.authenticated ? "in" : "out"))
      .catch(() => alive && setAuth("out"));
    return () => { alive = false; };
  }, []);

  if (auth === "checking")
    return <div className="vb vba" dir="rtl"><div className="vba-wrap" style={{ padding: "60px 28px" }}><div className="vb-skel" /><div className="vb-skel" /></div></div>;
  if (auth === "out") return <AdminLogin onDone={() => { qc.removeQueries({ queryKey: getListManagedVoicesQueryKey() }); setAuth("in"); }} />;
  return <Manager onLogout={() => { qc.removeQueries({ queryKey: getListManagedVoicesQueryKey() }); setAuth("out"); }} />;
}
