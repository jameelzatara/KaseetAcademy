/** Section 3 — المستحقّات. Admin only. */
import { useEffect, useState } from 'react';
import { RefreshCw, Download, MessageCircle, AlertTriangle } from 'lucide-react';
import { api, COURSE_NAMES, waLink, fmtDate, money, waAmount, dueReminderText, downloadCsv } from '../api';
import { TableCard, useToast } from '../components';
import type { DueRow } from '@workspace/admin-types';

export default function Dues() {
  const toast = useToast();
  const [rows, setRows] = useState<DueRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api<{ dues: DueRow[] }>('/admin/dues')
      .then(d => setRows(d.dues))
      .catch(e => toast(e.message, 'err'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const totalDue = rows.reduce((s, r) => s + Number(r.remaining_jod), 0);
  const totalDueUSD = rows.reduce((s, r) => s + Number(r.remaining_usd ?? 0), 0);

  return (
    <TableCard
      title={<>المستحقّات <span className="num" style={{ color: 'var(--gold)', fontSize: 13 }}>{money(totalDue, totalDueUSD)}</span></>}
      loading={loading}
      empty={!loading && rows.length === 0 && 'لا مستحقّات — جميع الطلبات مسدَّدة'}
      actions={<>
        <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
        <button className="ka-btn ka-btn--ghost ka-btn--sm" disabled={!rows.length} onClick={() => downloadCsv('kaseet-dues.csv',
          ['رقم الطلب', 'الطالب', 'الهاتف', 'الدورة', 'الدفعة', 'العملة', 'الإجمالي', 'المدفوع', 'المتبقّي', 'موعد الاستحقاق'],
          rows.map(r => {
            const usd = Number(r.remaining_usd ?? 0) > 0;
            return [r.id, `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim(), r.phone, COURSE_NAMES[r.course_slug] ?? r.course_slug, r.cohort_id,
              usd ? 'USD' : 'JOD', usd ? r.total_usd : r.total_jod, usd ? r.paid_usd : r.paid_jod, usd ? r.remaining_usd : r.remaining_jod,
              r.next_due_at ? fmtDate(r.next_due_at) : 'بلا موعد'];
          }))}>
          <Download size={13} /> تصدير Excel
        </button>
      </>}
    >
      <table>
        <thead><tr>
          <th>الطالب</th><th>الهاتف</th><th>الدورة</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقّي</th><th>الاستحقاق القادم</th><th />
        </tr></thead>
        <tbody>
          {rows.map(r => {
            const usd = Number(r.remaining_usd ?? 0) > 0;

            const unit = usd ? 'USD' : 'د.أ';
            const name = `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || '—';
            // Past its due date — or, with no date set, older than 30 days (same rule as the overview).
            const overdue = r.next_due_at
              ? new Date(r.next_due_at).getTime() < Date.now() - 24 * 3600 * 1000
              : new Date(r.created_at).getTime() < Date.now() - 30 * 24 * 3600 * 1000;
            const waText = dueReminderText({
              name: r.first_name, orderId: r.id, course: COURSE_NAMES[r.course_slug] ?? r.course_slug,
              amount: waAmount((usd ? r.remaining_usd : r.remaining_jod) ?? 0, usd), dueAt: r.next_due_at,
            });
            return (
              <tr key={r.id}>
                <td style={{ color: 'var(--t1)', fontWeight: 700 }}>{name}<div className="num" style={{ fontSize: 10.5, color: 'var(--t4)', direction: 'ltr', textAlign: 'right' }}>{r.id}</div></td>
                <td className="num" style={{ direction: 'ltr', textAlign: 'right' }}>{r.phone ?? '—'}</td>
                <td>{COURSE_NAMES[r.course_slug] ?? r.course_slug} <span className="num" style={{ color: 'var(--t4)' }}>#{r.cohort_id}</span></td>
                <td className="num">{usd ? r.total_usd : r.total_jod} {unit}</td>
                <td className="num" style={{ color: '#6FD79B' }}>{usd ? r.paid_usd : r.paid_jod} {unit}</td>
                <td className="num" style={{ color: 'var(--gold)', fontWeight: 700 }}>{usd ? r.remaining_usd : r.remaining_jod} {unit}</td>
                <td style={overdue ? { color: '#F0918A', fontWeight: 700 } : undefined}>{r.next_due_at ? fmtDate(r.next_due_at) : 'بلا موعد'}{overdue ? <AlertTriangle size={13} strokeWidth={2.2} style={{ verticalAlign: '-2px', marginInlineStart: 4 }} aria-label="متأخّر" /> : null}</td>
                <td>
                  {r.phone && (
                    <a href={waLink(r.phone, waText)} target="_blank" rel="noopener noreferrer" className="ka-btn ka-btn--ghost ka-btn--sm" style={{ textDecoration: 'none', color: '#6FD79B' }}>
                      <MessageCircle size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />تذكير
                    </a>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableCard>
  );
}
