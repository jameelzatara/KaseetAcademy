/** Students of one cohort: who paid, what is still owed (both currencies), WhatsApp to all, Excel export. */
import { useEffect, useMemo, useState } from 'react';
import { Download, MessageCircle, FlaskConical } from 'lucide-react';
import {
  api, COURSE_NAMES, ORDER_STATUS, fmtDate, money, waLink, downloadCsv,
  orderName, orderPhone, orderPaid, orderRemaining, WA_SIGNATURE,
} from '../api';
import { Modal, StatusBadge, useToast } from '../components';
import type { Order } from '@workspace/admin-types';

/** Orders that no longer hold a seat go to the bottom of the list. */
const INACTIVE = new Set(['cancelled', 'refunded', 'pending', 'overbooked']);

export default function CohortRoster({ cohortId, courseSlug, onClose }: {
  cohortId: number; courseSlug?: string; onClose: () => void;
}) {
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [waOpen, setWaOpen] = useState(false);
  const [waText, setWaText] = useState(`أهلاً {الاسم} 👋\n${WA_SIGNATURE}`);

  useEffect(() => {
    api<{ orders: Order[] }>(`/admin/orders?cohortId=${cohortId}`)
      .then(d => setOrders(d.orders ?? []))
      .catch(e => toast(e.message, 'err'))
      .finally(() => setLoading(false));
  }, [cohortId]);

  const rows = useMemo(() => [...orders].sort((a, b) =>
    Number(INACTIVE.has(a.status)) - Number(INACTIVE.has(b.status)) || orderName(a).localeCompare(orderName(b), 'ar')), [orders]);
  const active = rows.filter(o => !INACTIVE.has(o.status) && !o.isTest);
  const totals = active.reduce((t, o) => {
    const p = orderPaid(o), r = orderRemaining(o);
    return { paidJ: t.paidJ + p.jod, paidU: t.paidU + p.usd, remJ: t.remJ + r.jod, remU: t.remU + r.usd };
  }, { paidJ: 0, paidU: 0, remJ: 0, remU: 0 });
  const course = courseSlug ? (COURSE_NAMES[courseSlug] ?? courseSlug) : '';

  function exportCsv() {
    downloadCsv(`cohort-${cohortId}-students.csv`,
      ['رقم الطلب', 'الطالب', 'الهاتف', 'البريد', 'الحالة', 'المدفوع (د.أ)', 'المدفوع ($)', 'المتبقّي (د.أ)', 'المتبقّي ($)', 'تاريخ الطلب'],
      rows.map(o => {
        const p = orderPaid(o), r = orderRemaining(o);
        return [o.id, orderName(o), orderPhone(o), o.email ?? o.customer?.email ?? '', ORDER_STATUS[o.status]?.label ?? o.status,
          p.jod, p.usd, r.jod, r.usd, fmtDate(o.createdAt)];
      }));
  }

  return (
    <Modal title={`طلاب الدفعة #${cohortId}${course ? ` — ${course}` : ''}`}
      sub={loading ? undefined : `المسجّلون: ${active.length} · المدفوع: ${money(totals.paidJ, totals.paidU)} · المتبقّي: ${money(totals.remJ, totals.remU)}`}
      onClose={onClose} width={760}>
      {loading ? <div className="ka-empty">جارٍ التحميل…</div>
        : rows.length === 0 ? <div className="ka-empty">لا طلبات في هذه الدفعة</div>
        : (
          <>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={() => setWaOpen(v => !v)}><MessageCircle size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />رسالة لكل الطلاب ({active.length})</button>
              <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={exportCsv}><Download size={13} /> تصدير Excel</button>
            </div>
            {waOpen && (
              <div className="ka-card" style={{ marginBottom: 12, padding: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--t4)', marginBottom: 6 }}>نص الرسالة — {'{الاسم}'} يُستبدَل باسم كل طالب، ثم تُفتح المحادثات واحدة واحدة.</div>
                <textarea rows={4} value={waText} onChange={e => setWaText(e.target.value)} style={{ width: '100%' }} aria-label="نص الرسالة الجماعية" />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {active.filter(o => orderPhone(o)).map(o => (
                    <a key={o.id} className="ka-btn ka-btn--ghost ka-btn--sm" style={{ textDecoration: 'none', color: '#6FD79B' }}
                      target="_blank" rel="noopener noreferrer"
                      href={waLink(orderPhone(o), waText.replaceAll('{الاسم}', o.firstName ?? o.customer?.firstName ?? '').replace(/ {2,}/g, ' '))}>
                      <MessageCircle size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />{orderName(o) || o.id}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div className="ka-table-wrap">
              <table>
                <thead><tr><th>الطالب</th><th>الهاتف</th><th>الحالة</th><th>المدفوع</th><th>المتبقّي</th><th>التاريخ</th></tr></thead>
                <tbody>
                  {rows.map(o => {
                    const st = ORDER_STATUS[o.status] ?? { label: o.status, tone: 'gray' as const };
                    const p = orderPaid(o), r = orderRemaining(o);
                    const owes = r.jod > 0 || r.usd > 0;
                    return (
                      <tr key={o.id} style={INACTIVE.has(o.status) || o.isTest ? { opacity: 0.5 } : undefined}>
                        <td style={{ color: 'var(--t1)', fontWeight: 700 }}>{orderName(o) || '—'}<div className="num" style={{ fontSize: 10.5, color: 'var(--t4)', direction: 'ltr', textAlign: 'right' }}>{o.id}</div></td>
                        <td className="num" style={{ direction: 'ltr', textAlign: 'right' }}>{orderPhone(o) || '—'}</td>
                        <td><StatusBadge tone={st.tone}>{st.label}</StatusBadge>{o.isTest && <> <StatusBadge tone="gray"><FlaskConical size={12} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />تجريبي</StatusBadge></>}</td>
                        <td className="num" style={{ color: '#6FD79B' }}>{money(p.jod, p.usd)}</td>
                        <td className="num" style={owes ? { color: 'var(--gold)', fontWeight: 700 } : undefined}>{owes ? money(r.jod, r.usd) : '—'}</td>
                        <td>{fmtDate(o.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
    </Modal>
  );
}
