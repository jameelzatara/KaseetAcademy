/** Inside an opened order: team notes, moving the student to another cohort, and the change log. */
import { useState } from 'react';
import { History } from 'lucide-react';
import { api, ORDER_STATUS, fmtDate, fmtDateTime } from '../api';
import { ConfirmDialog, useToast } from '../components';
import type { Order } from '@workspace/admin-types';

export interface MoveTarget { cohortId: number; start: string; enrolled?: number; capacity?: number }
interface AuditRow { actor: string; action: string; details: Record<string, any>; createdAt: string }

const METHOD: Record<string, string> = { cash: 'نقداً', bank_transfer: 'تحويل بنكي' };

/** One readable line per logged change. */
function describe(r: AuditRow): string {
  const d = r.details ?? {};
  switch (r.action) {
    case 'status': return `غيّر الحالة: ${ORDER_STATUS[d.from]?.label ?? d.from} ← ${ORDER_STATUS[d.to]?.label ?? d.to}`;
    case 'payment': return d.amountUSD != null
      ? `سجّل $${d.amountUSD} (${METHOD[d.method] ?? d.method})`
      : `سجّل القسط ${d.seq} (${METHOD[d.method] ?? d.method})`;
    case 'due_date': return d.dueAt ? `حدّد موعد الدفع ${fmtDate(d.dueAt)}` : 'أزال موعد الدفع';
    case 'test': return d.isTest ? 'علّمه طلباً تجريبياً' : 'ألغى علامة «تجريبي»';
    case 'notes': return 'عدّل الملاحظات';
    case 'moved': return `نقله من الدفعة #${d.from} إلى #${d.to}`;
    default: return r.action;
  }
}

export default function OrderExtras({ o, isAdmin, targets, onChanged }: {
  o: Order; isAdmin: boolean; targets: MoveTarget[]; onChanged: () => void;
}) {
  const toast = useToast();
  const [notes, setNotes] = useState(o.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const [confirmMove, setConfirmMove] = useState(false);
  const [log, setLog] = useState<AuditRow[] | null>(null);

  async function saveNotes() {
    setSaving(true);
    try {
      await api(`/admin/orders/${o.id}/notes`, { method: 'POST', body: { notes } });
      toast('حُفظت الملاحظات');
      onChanged();
    } catch (e: any) { toast(e.message, 'err'); }
    finally { setSaving(false); }
  }

  async function move() {
    setConfirmMove(false);
    try {
      await api(`/admin/orders/${o.id}/move`, { method: 'POST', body: { cohortId: Number(moveTo) } });
      toast(`نُقل الطالب إلى الدفعة #${moveTo}`);
      setMoveTo('');
      onChanged();
    } catch (e: any) { toast(e.message, 'err'); }
  }

  async function toggleLog() {
    if (log) { setLog(null); return; }
    try {
      const d = await api<{ log: AuditRow[] }>(`/admin/orders/${o.id}/audit`);
      setLog(d.log);
    } catch (e: any) { toast(e.message, 'err'); }
  }

  return (
    <div style={{ display: 'grid', gap: 10, marginBottom: 14 }}>
      <div>
        <label htmlFor={`notes-${o.id}`} style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--t3)' }}>ملاحظات الفريق</label>
        <textarea id={`notes-${o.id}`} rows={2} value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="مثلاً: اتفقنا يدفع القسط الثاني بداية الشهر" style={{ width: '100%', marginTop: 4 }} />
        {notes !== (o.notes ?? '') && (
          <button className="ka-btn ka-btn--violet ka-btn--sm" disabled={saving} onClick={saveNotes} style={{ marginTop: 6 }}>
            {saving ? 'جارٍ الحفظ…' : 'حفظ الملاحظات'}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {isAdmin && targets.length > 0 && !['cancelled', 'refunded'].includes(o.status) && (
          <>
            <select className="ka-inline-select" value={moveTo} onChange={e => setMoveTo(e.target.value)} aria-label="نقل إلى دفعة أخرى">
              <option value="">نقل إلى دفعة أخرى…</option>
              {targets.map(t => (
                <option key={t.cohortId} value={t.cohortId}>
                  #{t.cohortId} · تبدأ {fmtDate(t.start)}{t.capacity != null ? ` · ${t.enrolled}/${t.capacity}` : ''}
                </option>
              ))}
            </select>
            {moveTo && <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={() => setConfirmMove(true)}>نقل</button>}
          </>
        )}
        <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={toggleLog}><History size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />{log ? 'إخفاء سجل التغييرات' : 'سجل التغييرات'}</button>
      </div>

      {log && (
        <div className="ka-card" style={{ padding: 10, fontSize: 12.5 }}>
          {log.length === 0
            ? <div style={{ color: 'var(--t4)' }}>لا تغييرات مسجّلة بعد (السجل يبدأ من الآن).</div>
            : log.map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '4px 0', borderBottom: i < log.length - 1 ? '1px solid var(--line)' : undefined }}>
                  <span className="num" style={{ color: 'var(--t4)', minWidth: 120 }}>{fmtDateTime(r.createdAt)}</span>
                  <b style={{ minWidth: 70 }}>{r.actor}</b>
                  <span>{describe(r)}</span>
                </div>
              ))}
        </div>
      )}

      {confirmMove && (
        <ConfirmDialog
          title={`نقل الطالب إلى الدفعة #${moveTo}`}
          message="سيُنقل مقعده من الدفعة الحالية إلى الجديدة. المبلغ المدفوع والأقساط تبقى كما هي."
          confirmLabel="تأكيد النقل"
          onConfirm={move}
          onCancel={() => setConfirmMove(false)}
        />
      )}
    </div>
  );
}
