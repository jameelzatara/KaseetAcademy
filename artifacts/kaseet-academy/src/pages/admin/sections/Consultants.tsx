/** Section 8 — المستشارون. Admin sees all + CRUD; consultant sees own stats only. */
import { useEffect, useState } from 'react';
import { Plus, Pencil, RefreshCw, Power } from 'lucide-react';
import { api, COURSE_NAMES, fmtDateTime, money, countAr, ORDERS_AR } from '../api';
import { Modal, Field, StatusBadge, KpiCard, TableCard, ConfirmDialog, useToast } from '../components';
import { useAdminAuth } from '../context';
import type { ConsultantPerformance, ConsultantAccount } from '@workspace/admin-types';

type StaffRole = 'consultant' | 'admin' | 'sound_engineer';
const ROLE_LABEL: Record<StaffRole, string> = { consultant: 'مستشار', admin: 'مدير', sound_engineer: 'مهندس صوت' };
const emptyForm = { name: '', email: '', password: '', isActive: true, role: 'consultant' as StaffRole };
type Account = ConsultantAccount & { role?: string; lastLoginAt?: string | null };
type AuditRow = { id: number; accountId: number; accountName: string | null; actor: string; action: string; details: Record<string, any> | null; createdAt: string };
const AUDIT_LABEL: Record<string, string> = {
  created: 'أنشأ الحساب', updated: 'عدّل البيانات', activated: 'فعّل الحساب', deactivated: 'عطّل الحساب',
  role_changed: 'غيّر الدور', password_changed: 'غيّر كلمة المرور',
};
const auditDetail = (r: AuditRow) => {
  const d = r.details ?? {};
  const parts: string[] = [];
  if (d.role) parts.push(`الدور: ${ROLE_LABEL[d.role.from as StaffRole] ?? d.role.from} ← ${ROLE_LABEL[d.role.to as StaffRole] ?? d.role.to}`);
  if (d.name) parts.push(`الاسم: ${d.name.from} ← ${d.name.to}`);
  if (d.email) parts.push(`البريد: ${d.email.from} ← ${d.email.to}`);
  if (d.password) parts.push('كلمة مرور جديدة');
  return parts.join(' · ');
};
const roleOf = (a: unknown): StaffRole => { const r = (a as { role?: string } | undefined)?.role; return r === 'admin' || r === 'sound_engineer' ? r : 'consultant'; };

export default function Consultants() {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const toast = useToast();
  const [rows, setRows] = useState<ConsultantPerformance[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [show, setShow] = useState<'all' | 'active' | 'inactive'>('all');
  const [toggle, setToggle] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ mode: 'new' } | { mode: 'edit'; row: Account } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [err, setErr] = useState('');

  const load = () => {
    setLoading(true);
    const jobs: Promise<any>[] = [
      api<{ performance: ConsultantPerformance[] }>('/admin/consultants/performance').then(d => setRows(d.performance)),
    ];
    if (isAdmin) {
      jobs.push(api<{ consultants: Account[] }>('/admin/consultants').then(d => setAccounts(d.consultants)).catch(() => {}));
      jobs.push(api<{ audit: AuditRow[] }>('/admin/consultants/audit').then(d => setAudit(d.audit)).catch(() => {}));
    }
    Promise.all(jobs).catch(e => toast(e.message, 'err')).finally(() => setLoading(false));
  };
  useEffect(load, [isAdmin]);

  async function save() {
    if (!form.name.trim() || !form.email.trim()) { setErr('الاسم والبريد مطلوبان'); return; }
    if (modal?.mode === 'new' && !form.password) { setErr('كلمة المرور مطلوبة'); return; }
    try {
      if (modal?.mode === 'new') {
        await api('/admin/consultants', { method: 'POST', body: { name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role } });
        toast('أُضيف الحساب');
      } else if (modal?.mode === 'edit') {
        const body: any = { name: form.name.trim(), email: form.email.trim(), isActive: form.isActive, role: form.role };
        if (form.password) body.password = form.password;
        await api(`/admin/consultants/${modal.row.id}`, { method: 'PUT', body });
        toast('حُدّثت البيانات');
      }
      setModal(null);
      load();
    } catch (e: any) { setErr(e.message); }
  }

  async function confirmToggle() {
    const a = toggle; setToggle(null);
    if (!a) return;
    try {
      await api(`/admin/consultants/${a.id}`, { method: 'PUT', body: { isActive: !a.isActive } });
      toast(a.isActive ? 'عُطّل الحساب وخرج من كل الأجهزة' : 'فُعّل الحساب');
      load();
    } catch (e: any) { toast(e.message, 'err'); }
  }

  // Consultant self-view: KPI cards for their own performance
  if (!isAdmin) {
    const me = rows.find(r => r.id === user?.id) ?? rows[0];
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
        </div>
        <div className="ka-kpis">
          <KpiCard label="طلبات عبر إحالاتك" value={me ? String(me.ordersAll) : '—'} sub={me ? `${me.orders30d} في آخر 30 يوماً` : undefined} loading={loading} />
          <KpiCard label="إيرادات إحالاتك" gold value={me ? money(me.revenueJOD, me.revenueUSD) : '—'} loading={loading} />
          <KpiCard label="نسبة التحويل" value={me?.conversionRate != null ? `${me.conversionRate}%` : '—'} loading={loading} />
          <KpiCard label="أكثر دورة إحالةً" value={me?.topCourse ? (COURSE_NAMES[me.topCourse] ?? me.topCourse) : '—'} loading={loading} />
        </div>
      </>
    );
  }

  const email = (id: number) => accounts.find(a => a.id === id)?.email ?? '—';
  const isSelf = (id: number) => user?.id === id;
  const visible = rows.filter(r => show === 'all' || (show === 'active' ? r.isActive : !r.isActive));

  return (
    <>
      <TableCard
        title="الفريق والحسابات"
        loading={loading}
        empty={!loading && rows.length === 0 && 'لا حسابات بعد'}
        actions={<>
          <select className="ka-inline-select" value={show} onChange={e => setShow(e.target.value as typeof show)} aria-label="عرض الحسابات">
            <option value="all">كلّ الحسابات ({rows.length})</option>
            <option value="active">الفعّالة ({rows.filter(r => r.isActive).length})</option>
            <option value="inactive">المعطّلة ({rows.filter(r => !r.isActive).length})</option>
          </select>
          <button className="ka-btn ka-btn--ghost ka-btn--sm" onClick={load}><RefreshCw size={13} /> تحديث</button>
          <button className="ka-btn ka-btn--violet ka-btn--sm" onClick={() => { setForm(emptyForm); setErr(''); setModal({ mode: 'new' }); }}><Plus size={14} /> حساب جديد</button>
        </>}
      >
        <table>
          <thead><tr>
            <th>الاسم</th><th>الدور</th><th>البريد</th><th>آخر دخول</th><th>الإحالات</th><th>الحالة</th><th />
          </tr></thead>
          <tbody>
            {visible.map(r => (
              <tr key={r.id}>
                <td style={{ color: 'var(--t1)', fontWeight: 700 }}>{r.name}</td>
                <td><StatusBadge tone={roleOf(accounts.find(a => a.id === r.id)) === 'sound_engineer' ? 'gold' : roleOf(accounts.find(a => a.id === r.id)) === 'admin' ? 'violet' : 'blue'}>{ROLE_LABEL[roleOf(accounts.find(a => a.id === r.id))]}</StatusBadge></td>
                <td style={{ direction: 'ltr', textAlign: 'right' }}>{email(r.id)}</td>
                <td className="num">{fmtDateTime(accounts.find(a => a.id === r.id)?.lastLoginAt ?? null)}</td>
                {/* Referrals in one cell — most accounts have none, so no row of zeros. */}
                <td>
                  {r.ordersAll > 0 ? (
                    <>
                      <span className="num" style={{ color: 'var(--t1)', fontWeight: 700 }}>{countAr(r.ordersAll, ORDERS_AR)}</span>
                      <span className="num" style={{ color: '#6FD79B', marginInlineStart: 6 }}>{money(r.revenueJOD, r.revenueUSD)}</span>
                      <div style={{ fontSize: 11, color: 'var(--t4)' }}>
                        آخر 30 يوماً: <span className="num">{r.orders30d}</span>
                        {r.topCourse ? ` · ${COURSE_NAMES[r.topCourse] ?? r.topCourse}` : ''}
                      </div>
                    </>
                  ) : '—'}
                </td>
                <td><StatusBadge tone={r.isActive ? 'green' : 'gray'}>{r.isActive ? 'فعّال' : 'معطَّل'}</StatusBadge></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="ka-icon-btn" title="تعديل" onClick={() => {
                    const acct = accounts.find(a => a.id === r.id);
                    setForm({ name: r.name, email: acct?.email ?? '', password: '', isActive: r.isActive, role: roleOf(acct) });
                    setErr('');
                    setModal({ mode: 'edit', row: acct ?? { id: r.id, name: r.name, email: '', isActive: r.isActive } });
                  }}><Pencil size={14} /></button>
                  {!isSelf(r.id) && (
                    <button className="ka-icon-btn" title={r.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'} aria-label={r.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                      style={{ color: r.isActive ? '#F2A3A3' : '#6FD79B' }}
                      onClick={() => setToggle(accounts.find(a => a.id === r.id) ?? { id: r.id, name: r.name, email: '', isActive: r.isActive })}>
                      <Power size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
      <p style={{ fontSize: 12, color: 'var(--t4)', margin: '10px 4px 0' }}>
        حسابات الفريق لا تُحذف أبداً. لإيقاف أحدهم عطّل حسابه، فيخرج من كل الأجهزة فوراً ويمكن تفعيله لاحقاً.
      </p>

      {audit.length > 0 && (
        <TableCard title="سجلّ تغييرات الحسابات">
          <table>
            <thead><tr><th>الوقت</th><th>الحساب</th><th>الإجراء</th><th>التفاصيل</th><th>بواسطة</th></tr></thead>
            <tbody>
              {audit.map(a => (
                <tr key={a.id}>
                  <td className="num">{fmtDateTime(a.createdAt)}</td>
                  <td style={{ color: 'var(--t1)', fontWeight: 700 }}>{a.accountName ?? `#${a.accountId}`}</td>
                  <td>{AUDIT_LABEL[a.action] ?? a.action}</td>
                  <td>{auditDetail(a) || '—'}</td>
                  <td>{a.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {toggle && (
        <ConfirmDialog
          title={toggle.isActive ? `تعطيل حساب ${toggle.name}` : `تفعيل حساب ${toggle.name}`}
          message={toggle.isActive
            ? 'لن يتمكّن من الدخول، وسيخرج من كل الأجهزة فوراً. بياناته وسجلّه يبقيان كما هما، ويمكنك تفعيله لاحقاً.'
            : 'سيتمكّن من الدخول مجدداً بكلمة مروره الحالية وبنفس دوره.'}
          confirmLabel={toggle.isActive ? 'تعطيل' : 'تفعيل'}
          danger={toggle.isActive}
          onConfirm={confirmToggle}
          onCancel={() => setToggle(null)}
        />
      )}

      {modal && (
        <Modal title={modal.mode === 'new' ? 'حساب جديد' : `تعديل: ${modal.mode === 'edit' ? modal.row.name : ''}`} onClose={() => setModal(null)} width={440}>
          {err && <div className="ka-form-err">{err}</div>}
          <Field label="الاسم"><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
          <Field label="الدور">
            <select value={form.role} disabled={modal.mode === 'edit' && isSelf(modal.row.id)} onChange={e => setForm(f => ({ ...f, role: e.target.value as StaffRole }))}>
              <option value="consultant">مستشار (الطلبات والإحالات)</option>
              <option value="sound_engineer">مهندس صوت (مشاريع التخرّج فقط)</option>
              <option value="admin">مدير (صلاحيات كاملة)</option>
            </select>
          </Field>
          <Field label="البريد الإلكتروني"><input type="email" dir="ltr" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></Field>
          <Field label={modal.mode === 'new' ? 'كلمة المرور' : 'كلمة مرور جديدة (اتركها فارغة للإبقاء)'}>
            <input type="password" dir="ltr" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </Field>
          {modal.mode === 'edit' && !isSelf(modal.row.id) && (
            <div className="ka-checkbox-row">
              <input type="checkbox" id="cActive" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
              <label htmlFor="cActive">الحساب فعّال (يمكنه تسجيل الدخول)</label>
            </div>
          )}
          {modal.mode === 'edit' && (
            <p style={{ fontSize: 12, color: 'var(--t4)', margin: '0 0 12px' }}>
              {isSelf(modal.row.id) ? 'لا يمكنك تعطيل حسابك أو تغيير دورك بنفسك.' : 'تغيير كلمة المرور أو تعطيل الحساب يُخرجه من كل الأجهزة.'}
            </p>
          )}
          <div className="ka-form-actions">
            <button className="ka-btn ka-btn--violet" style={{ flex: 1, justifyContent: 'center' }} onClick={save}>حفظ</button>
            <button className="ka-btn ka-btn--ghost" onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}
    </>
  );
}
