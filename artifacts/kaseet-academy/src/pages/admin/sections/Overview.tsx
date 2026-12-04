/** Section 1 — لوحة رئيسية (KPI). Admin only. */
import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { api, money, countAr, ORDERS_AR, COURSE_NAMES, fmtDate, modeLabel } from '../api';
import { KpiCard } from '../components';
import type { KpiResponse, TodayResponse } from '@workspace/admin-types';

/** One "today" card: a count and where to go to act on it. */
function Task({ n, label, onClick }: { n: number; label: string; onClick: () => void }) {
  return (
    <button className={`ka-task${n === 0 ? ' ok' : ''}`} onClick={onClick}>
      <b>{n === 0 ? '✓' : n}</b><span>{label}</span>
    </button>
  );
}

export default function Overview({ goTo }: { goTo: (section: string) => void }) {
  const [kpi, setKpi] = useState<KpiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState<TodayResponse | null>(null);

  useEffect(() => {
    setLoading(true);
    api<KpiResponse>('/admin/kpi').then(setKpi).catch(() => {}).finally(() => setLoading(false));
    api<TodayResponse>('/admin/today').then(setToday).catch(() => {});
  }, []);

  // Seats come from the cohorts in the database (active, starting within 14 days).
  const seatRows = kpi?.seats ?? [];
  const totalAvailable = seatRows.reduce((s, c) => s + c.available, 0);
  const overdue = kpi?.dues.overdue ?? 0;

  return (
    <>
      {overdue > 0 && (
        <div className="ka-alert">
          <AlertTriangle size={17} />
          <span><b className="num">{countAr(overdue, ORDERS_AR)}</b> بمستحقّات متأخّرة (فات موعدها، أو مرّ عليها 30 يوماً بلا موعد)</span>
          <button className="ka-btn ka-btn--danger ka-btn--sm" onClick={() => goTo('dues')}>عرض المستحقّات</button>
        </div>
      )}
      {today && (
        <>
          <h3 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 10px', color: 'var(--t3)' }}>مهام اليوم</h3>
          <div className="ka-tasks">
            <Task n={today.dueToday ?? 0} label="أقساط موعدها اليوم" onClick={() => goTo('dues')} />
            <Task n={today.overdue ?? 0} label="أقساط فات موعدها" onClick={() => goTo('dues')} />
            <Task n={today.noDueDate ?? 0} label="مستحقّات بلا موعد دفع" onClick={() => goTo('orders')} />
            <Task n={today.voicePending} label="تقييمات صوتية بانتظار المراجعة" onClick={() => goTo('voice')} />
            <Task n={today.missedPayments ?? 0} label="مدفوعات بلا تأكيد" onClick={() => goTo('settings')} />
            <Task n={today.newOrdersToday ?? 0} label="طلبات جديدة اليوم" onClick={() => goTo('orders')} />
          </div>
          {today.cohortsThisWeek.length > 0 && (
            <div className="ka-card" style={{ marginBottom: 18, padding: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>دفعات تبدأ هذا الأسبوع</div>
              {today.cohortsThisWeek.map(c => (
                <button key={c.cohortId} className="ka-task" style={{ width: '100%', marginBottom: 6 }} onClick={() => goTo('cohorts')}>
                  <span className="num" style={{ color: 'var(--t4)' }}>#{c.cohortId}</span>
                  <span style={{ flex: 1 }}>{COURSE_NAMES[c.courseSlug] ?? c.courseSlug} · {modeLabel(c.mode)} · {fmtDate(c.start)}</span>
                  <span className="num">{c.enrolled}/{c.capacity}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <div className="ka-kpis">
        <KpiCard label="الإيرادات المستلمة هذا الشهر"
          value={kpi ? money(kpi.revenue.thisMonth, kpi.revenue.thisMonthUSD) : '—'}
          sub={kpi && (kpi.revenue.lastMonth || kpi.revenue.lastMonthUSD) ? `الشهر الماضي: ${money(kpi.revenue.lastMonth, kpi.revenue.lastMonthUSD)}` : undefined}
          delta={kpi?.revenue.delta ?? null} deltaUnit="%" loading={loading} />
        <KpiCard label="المستحقّات غير المسدَّدة" gold
          value={kpi ? money(kpi.dues.total, kpi.dues.totalUSD) : '—'}
          sub={kpi ? `عدد الطلبات: ${kpi.dues.count}` : undefined} loading={loading} />
        <KpiCard label="المقاعد المتاحة (14 يوماً)"
          value={loading ? '—' : String(totalAvailable)}
          sub={seatRows.length ? `الدفعات القادمة: ${seatRows.length}` : 'لا دفعات تبدأ خلال 14 يوماً'} loading={loading} />
        <KpiCard label="طلبات جديدة (7 أيام)"
          value={kpi ? String(kpi.newOrders.last7) : '—'}
          delta={kpi?.newOrders.delta ?? null} deltaUnit="" loading={loading} />
        <KpiCard label="نسبة اكتمال الأقساط"
          value={kpi?.completion.pct != null ? `${kpi.completion.pct}%` : '—'}
          delta={kpi?.completion.delta ?? null} deltaUnit=" نقطة" loading={loading} />
      </div>
    </>
  );
}
