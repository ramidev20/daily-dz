import type { Bill, BillPayment } from '../data/types';
import { dayKey, daysBetween } from './date';

export type BillState = 'overdue' | 'soon' | 'later';

/** Days until due (negative = late) and bucket. "soon" = within 7 days. */
export function billStatus(b: Bill, today = dayKey()): { days: number; state: BillState } {
  const days = daysBetween(today, b.due);
  return { days, state: days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'later' };
}

export const activeBills = (bills: Bill[]) =>
  bills.filter((b) => !b.archived).sort((a, b) => a.due.localeCompare(b.due));

/** Sum of bills due (or overdue) by the end of the current month. */
export function dueThisMonth(bills: Bill[], today = dayKey()) {
  const monthEnd = `${today.slice(0, 7)}-31`;
  return activeBills(bills).filter((b) => b.due <= monthEnd).reduce((s, b) => s + b.amount, 0);
}

/** Recurring cost spread per month (a 9 000 DA quarterly bill counts 3 000 DA/month). */
export const monthlyAverage = (bills: Bill[]) =>
  activeBills(bills).filter((b) => b.every > 0).reduce((s, b) => s + b.amount / b.every, 0);

/** Totals paid per month for the last `n` months, oldest first. */
export function paidByMonth(payments: BillPayment[], n = 6, now = new Date()) {
  const out: { key: string; month: number; total: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ key, month: d.getMonth(), total: 0 });
  }
  for (const p of payments) {
    const slot = out.find((o) => p.paidOn.startsWith(o.key));
    if (slot) slot.total += p.amount;
  }
  return out;
}
