import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { downloadSample } from "./download";

type Props = { sampleId: number; label: string; onError: (message: string) => void; className?: string; children?: React.ReactNode; testId: string };

export function DownloadButton({ sampleId, label, onError, className = "vba-dl", children, testId }: Props) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try { await downloadSample(sampleId); }
    catch (e) {
      const status = (e as { status?: number }).status;
      onError(status === 401 || status === 403 ? "انتهت الجلسة. سجّل الدخول من جديد."
        : status === 404 ? "ملف الصوت غير موجود." : "تعذّر تحميل الملف. حاول مرة أخرى.");
    } finally { setBusy(false); }
  };
  return (
    <button type="button" className={className} onClick={start} disabled={busy} aria-label={label} title={label} data-testid={testId}>
      {busy ? <LoaderCircle size={16} className="vba-spin" aria-hidden /> : <Download size={16} aria-hidden />}
      {children}
    </button>
  );
}
