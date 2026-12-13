/** Section 11 — الإعدادات. Admin only: password note + email log with resend. */
import { useEffect, useState } from 'react';
import { RefreshCw, Undo2 } from 'lucide-react';
import { api, fmtDateTime } from '../api';
import { StatusBadge, TableCard, useToast } from '../components';
import type { EmailLogEntry } from '@workspace/admin-types';

interface MissedWebhook { sessionId: string; createdAt: string; orderId: string | null; orderStatus: string | null }

export default function Settings() {
  const toast = useToast();
  const [logs, setLogs] = useState<EmailLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [missed, setMissed] = useState<MissedWebhook[]>([]);

  const load = () => {
    setLoading(true);
    api<{ logs: EmailLogEntry[] }>('/admin/email-log')
      .then(d => setLogs(d.logs))
      .catch(e => toast(e.message, 'err'))
      .finally(() => setLoading(false));
    api<{ missed: MissedWebhook[] }>('/admin/missed-webhooks').then(d => setMissed(d.missed)).catch(() => {});
  };
  useEffect(load, []);

  async function resolveMissed(sessionId: string) {
    try {
      await api(`/admin/missed-webhooks/${encodeURIComponent(sessionId)}/resolve`, { method: 'POST' });
      setMissed(m => m.filter(x => x.sessionId !== sessionId));
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function resend(id: number) {
    setBusy(id);
    try {
      await api(`/admin/email-log/${id}/resend`, { method: 'POST' });
      toast('أُعيد الإرسال');
      load();
    } catch (e: any) { toast(e.message, 'err'); }
    finally { setBusy(null); }
  }

  return (
    <>
      <div className="ka-card" style={{ marginBottom: 20, maxWidth: 560 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>كلمة مرور المدير</h3>
        <p style={{ fontSize: 12.5, color: 'var(--t4)', margin: 0, lineHeight: 1.7 }}>
          كلمة مرور المدير محفوظة كمتغيّر سرّي في بيئة الاستضافة (ADMIN_PASSWORD) ولا تُعدَّل من هنا.
          لتغييرها: حدّث قيمة ADMIN_PASSWORD في إعدادات Render (Environment) ثم أعد نشر الخادم. بعد التغيير تنتهي كل جلسات المدير القديمة تلقائياً.
        </p>
      </div>

      {missed.length > 0 && (
        <TableCard title={<>مدفوعات بلا تأكيد <span className="num" style={{ color: '#F0918A', fontSize: 13 }}>({missed.length})</span></>}>
          <p style={{ fontSize: 12.5, color: 'var(--t4)', margin: '0 0 10px', lineHeight: 1.7 }}>
            طلاب دفعوا ولم تظهر لهم صفحة التأكيد خلال 20 ثانية. إن ظهر رقم طلب فقد وصل لاحقاً — تأكّد وأغلقه. وإلا افتح الجلسة في Stripe وتواصل مع الطالب.
          </p>
          <table>
            <thead><tr><th>الوقت</th><th>جلسة Stripe</th><th>الطلب</th><th /></tr></thead>
            <tbody>
              {missed.map(m => (
                <tr key={m.sessionId}>
                  <td>{fmtDateTime(m.createdAt)}</td>
                  <td className="num" style={{ direction: 'ltr', textAlign: 'right', fontSize: 11.5 }}>
                    <a href={`https://dashboard.stripe.com/${m.sessionId.startsWith('cs_test_') ? 'test/' : ''}checkout/sessions/${m.sessionId}`}
                      target="_blank" rel="noopener noreferrer" style={{ color: 'var(--violet)' }}>{m.sessionId.slice(0, 22)}…</a>
                  </td>
                  <td className="num">{m.orderId ? <span style={{ color: '#6FD79B' }}>✓ {m.orderId}</span> : <span style={{ color: '#F0918A' }}>لم يُنشأ طلب</span>}</td>
                  <td><button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={() => resolveMissed(m.sessionId)}>✓ تمّت المتابعة</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      <TableCard
        title="سجلّ البريد الإلكتروني"
        loading={loading}
        empty={!loading && logs.length === 0 && 'لا رسائل بعد'}
        actions={<button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>}
      >
        <table>
          <thead><tr><th>الطلب</th><th>المستلم</th><th>الموضوع</th><th>الحالة</th><th>الخطأ</th><th>الوقت</th><th /></tr></thead>
          <tbody>
            {logs.map(e => (
              <tr key={e.id}>
                <td className="num" style={{ direction: 'ltr', textAlign: 'right' }}>{e.order_id ?? '—'}</td>
                <td style={{ direction: 'ltr', textAlign: 'right' }}>{e.to_address}</td>
                <td>{e.subject}</td>
                <td><StatusBadge tone={e.status === 'sent' ? 'green' : 'red'}>{e.status === 'sent' ? 'أُرسل' : 'فشل'}</StatusBadge></td>
                <td style={{ color: '#F0918A', fontSize: 11.5, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.error ?? '—'}</td>
                <td>{fmtDateTime(e.sent_at)}</td>
                <td>
                  {e.status !== 'sent' && e.order_id && (
                    <button className="ka-btn ka-btn--ghost ka-btn--sm" disabled={busy === e.id} onClick={() => resend(e.id)}>
                      {busy === e.id ? '…' : <><Undo2 size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />إعادة إرسال</>}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </>
  );
}
