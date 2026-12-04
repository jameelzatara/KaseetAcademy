/** Admin API helper — session-cookie fetch with Arabic error surfacing. */
import type { Order } from '@workspace/admin-types';

const API = '/api';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const resp = await fetch(`${API}${path}`, {
    method: opts.method ?? 'GET',
    credentials: 'include',
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  let data: any = null;
  try { data = await resp.json(); } catch { /* empty body */ }
  // A session that ended (password changed, account disabled) sends the panel back to the login screen.
  if (resp.status === 401 && !path.endsWith('/login') && !path.endsWith('/consultants/me')) {
    window.dispatchEvent(new Event('kaseet-admin-signed-out'));
  }
  if (!resp.ok) throw new ApiError(resp.status, data?.error ?? `خطأ (${resp.status})`);
  return data as T;
}

// ── Shared domain constants ────────────────────────────────
export const COURSE_NAMES: Record<string, string> = {
  voiceover:             'أساسيات التعليق',
  'voiceover-basics':    'أساسيات التعليق',
  'voiceover-live':      'أساسيات التعليق (أونلاين)',
  'voiceover-advanced':  'التعليق الصوتي · المتقدّم',
  presenter:             'المذيع المحترف',
  'public-speaking':     'فن الخطابة',
  'arabic-language':     'اللغة العربية',
  'masterclass-elam':    'ماستركلاس الإعلام',
  'masterclass-voice':   'ماستركلاس التعليق',
  'masterclass-khataba': 'ماستركلاس الخطابة',
  'masar-soti':          'ماستركلاس التعليق والأداء الصوتي',
  'masar-elami':         'ماستركلاس الإعلام المتكامل',
  'masar-khataba':       'ماستركلاس الخطابة',
};

export const ORDER_STATUS: Record<string, { label: string; tone: 'green' | 'gold' | 'violet' | 'red' | 'gray' | 'blue' }> = {
  deposit_paid:   { label: 'عربون مدفوع',  tone: 'gold' },
  paid_full:      { label: 'مدفوع كاملاً', tone: 'green' },
  partially_paid: { label: 'مدفوع جزئياً', tone: 'blue' },
  completed:      { label: 'مكتمل (انتهت الدورة)', tone: 'green' },
  refunded:       { label: 'مُسترَد',       tone: 'red' },
  cancelled:      { label: 'ملغى',          tone: 'red' },
  overbooked:     { label: 'حجز زائد',      tone: 'red' },
  pending:        { label: 'معلّق',          tone: 'gray' },
};

/** "1,200 د.أ + $750" — both currencies, skipping the empty one. */
export function money(jod: number, usd?: number | null): string {
  const parts: string[] = [];
  if (jod) parts.push(`${Math.round(jod).toLocaleString('en-US')} د.أ`);
  if (usd) parts.push(`$${Math.round(usd).toLocaleString('en-US')}`);
  return parts.length ? parts.join(' + ') : '0';
}

// ── Order helpers shared by the Orders, Cohorts and export screens ──
export function orderName(o: Order): string {
  return `${o.firstName ?? o.customer?.firstName ?? ''} ${o.lastName ?? o.customer?.lastName ?? ''}`.trim();
}
export function orderPhone(o: Order): string { return o.phone ?? o.customer?.phone ?? ''; }
/** Dollar-priced order: totals live in total_usd / charged_usd instead of the JOD columns. */
export function isUsdOrder(o: Order): boolean { return o.totalJOD === 0 && (o.totalUSD ?? 0) > 0; }
export function orderPaid(o: Order): { jod: number; usd: number } {
  return isUsdOrder(o) ? { jod: 0, usd: Number(o.chargedUsd ?? 0) } : { jod: Number(o.paidJOD ?? 0), usd: 0 };
}
export function orderRemaining(o: Order): { jod: number; usd: number } {
  if (['cancelled', 'refunded'].includes(o.status)) return { jod: 0, usd: 0 };
  return isUsdOrder(o)
    ? { jod: 0, usd: Math.max(0, Math.round((o.totalUSD - Number(o.chargedUsd ?? 0)) * 100) / 100) }
    : { jod: Math.max(0, Number(o.remainingJOD ?? 0)), usd: 0 };
}

/**
 * Downloads rows as a CSV file Excel opens directly (UTF-8 with BOM, so Arabic shows correctly).
 * Cells that start with = + - @ are prefixed with ' so Excel never runs them as formulas.
 */
export function downloadCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]): void {
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '﻿' + [header, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Arabic count: 1 → «طلب واحد», 2 → «طلبان», 3–10 → «3 طلبات», 11+ → «11 طلباً». */
export function countAr(n: number, [one, two, few, many]: readonly [string, string, string, string]): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${n === 0 ? few : many}`;
}
export const ORDERS_AR = ['طلب واحد', 'طلبان', 'طلبات', 'طلباً'] as const;

/** One word per study mode, everywhere in the panel. */
export function modeLabel(mode: string | null | undefined): string {
  return mode === 'live' ? 'أونلاين' : 'حضوري';
}

// ── WhatsApp wording shared by every template ──────────────
export const WA_SIGNATURE = '\n\nفريق كاسيت أكاديمي';
export function waHello(name?: string | null): string {
  const n = (name ?? '').trim();
  return n ? `أهلاً ${n} 👋` : 'أهلاً 👋';
}
/** "250 دينار أردني" / "$680 (دولار أمريكي)" — the currency is always spelled out for the student. */
export function waAmount(amount: number | string, usd: boolean): string {
  return usd ? `$${amount} (دولار أمريكي)` : `${amount} دينار أردني`;
}
/** Reminder for an unpaid instalment: amount, due date when set, and how to arrange payment. */
export function dueReminderText(p: { name?: string | null; orderId: string; course: string; amount: string; dueAt?: string | null }): string {
  return `${waHello(p.name)}\nتذكير بالقسط المتبقّي من طلبك ${p.orderId} (${p.course}):\n💳 المبلغ: ${p.amount}\n`
    + (p.dueAt ? `📅 موعد الاستحقاق: ${fmtDate(p.dueAt)}\n` : '')
    + `للدفع أو لأي استفسار يكفي الرد على هذه الرسالة، ونرتّب معك الطريقة الأنسب.${WA_SIGNATURE}`;
}

/**
 * Digits only, international form: 00962… → 962…, local 07… → 9627…,
 * and the trunk 0 typed after a country code is dropped (9620796… → 962796…).
 */
export function normPhone(phone: string | null | undefined): string {
  let d = (phone ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (/^07\d{8}$/.test(d)) return '962' + d.slice(1);
  const cc = ['962', '966', '971', '970', '972', '961', '963', '964', '965', '968', '973', '974', '967', '20', '212', '213', '216', '218', '249']
    .find(c => d.startsWith(c + '0'));
  if (!cc) return d;
  // A foreign number typed with its 00 prefix after our code (9620012016…) → 12016…
  if (d.startsWith(cc + '00')) return d.slice(cc.length + 2);
  return cc + d.slice(cc.length + 1);
}

export function waLink(phone: string, text: string) {
  const clean = normPhone(phone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

export function fmtDate(d: string | Date | null | undefined) {
  if (!d) return '—';
  // Arabic month names with Latin digits, like the rest of the site.
  return new Date(d).toLocaleDateString('ar-JO-u-nu-latn', { dateStyle: 'medium' });
}

export function fmtDateTime(d: string | Date | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleString('ar-JO-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' });
}
