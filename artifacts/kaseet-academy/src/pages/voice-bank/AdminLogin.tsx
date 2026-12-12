import { useState } from "react";
import { LOGO, jsonFetch } from "./shared";

export function AdminLogin({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) { setError("اكتب كلمة السر."); return; }
    setBusy(true); setError("");
    try {
      if (email.trim()) await jsonFetch("/api/admin/consultants/login", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
      else await jsonFetch("/api/admin/voices/login", { method: "POST", body: JSON.stringify({ password }) });
      try {
        await jsonFetch("/api/admin/voices/session");
        onDone();
      } catch {
        setError("تم تسجيل الدخول، لكن هذا الحساب لا يملك صلاحية إدارة الأصوات.");
      }
    } catch (err) {
      const s = (err as { status?: number }).status;
      setError(s === 503 ? "دخول المهندس غير مفعّل بعد. اطلب ضبط كلمة السر من الإدارة." : s === 401 || s === 403 ? "كلمة السر غير صحيحة." : s === 429 ? "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً." : (err as Error).message || "تعذّر تسجيل الدخول.");
    } finally { setBusy(false); }
  };

  return (
    <div className="vb vba" dir="rtl" lang="ar" style={{ padding: "40px 16px" }}>
      <form className="vba-login" onSubmit={submit}>
        <img src={LOGO} alt="كاسيت" style={{ height: 40, width: "auto", alignSelf: "flex-start" }} />
        <div>
          <div className="pop" style={{ fontSize: 12, letterSpacing: ".22em", color: "#FFC107", fontWeight: 700 }}>STUDENT WORK</div>
          <h1 style={{ margin: "6px 0 0", fontSize: 28, fontWeight: 900 }}>دخول مهندس الصوت</h1>
          <p style={{ margin: "8px 0 0", fontSize: 14, color: "#AAB5C7", lineHeight: 1.7 }}>اكتب كلمة سر المهندس. إن كان لديك حساب في كاسيت، أضف بريدك أيضاً.</p>
        </div>
        <label className="vba-field">
          <span className="vba-lbl">البريد الإلكتروني (اختياري)</span>
          <input className="vba-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" data-testid="input-email" />
        </label>
        <label className="vba-field">
          <span className="vba-lbl">كلمة السر</span>
          <input className="vba-input" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus data-testid="input-password" />
        </label>
        <button type="submit" className="vb-cta" disabled={busy} style={{ justifyContent: "center", padding: "13px 30px", fontSize: 16, opacity: busy ? 0.6 : 1 }} data-testid="button-login">
          {busy ? "جارٍ الدخول…" : "دخول"}
        </button>
        {error && <span style={{ fontSize: 14, fontWeight: 700, color: "#FF8A80" }} role="alert" data-testid="text-login-error">{error}</span>}
      </form>
    </div>
  );
}
