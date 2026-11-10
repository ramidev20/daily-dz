import type { BillPayment, Expense, ExpenseCat, IconName } from '../data/types';

export type BudgetCat = ExpenseCat | 'bills';

export const EXPENSE_CATS: ExpenseCat[] = [
  'groceries', 'transport', 'health', 'leisure', 'restaurant', 'clothing', 'education', 'home', 'charity', 'other',
];

export const CAT_META: Record<BudgetCat, { icon: IconName; color: string; bg: string }> = {
  groceries: { icon: 'cart-outline', color: '#B45309', bg: '#FEF3C7' },
  transport: { icon: 'bus', color: '#0369A1', bg: '#E0F2FE' },
  health: { icon: 'medical-bag', color: '#BE123C', bg: '#FFE4E6' },
  leisure: { icon: 'gamepad-variant-outline', color: '#7E22CE', bg: '#F3E8FF' },
  restaurant: { icon: 'silverware-fork-knife', color: '#C2410C', bg: '#FFEDD5' },
  clothing: { icon: 'tshirt-crew-outline', color: '#BE185D', bg: '#FCE7F3' },
  education: { icon: 'school-outline', color: '#4D7C0F', bg: '#ECFCCB' },
  home: { icon: 'sofa-outline', color: '#57534A', bg: '#F5F5F0' },
  charity: { icon: 'hand-heart-outline', color: '#0F766E', bg: '#CCFBF1' },
  other: { icon: 'dots-horizontal-circle-outline', color: '#475569', bg: '#F1F5F9' },
  bills: { icon: 'receipt', color: '#4338CA', bg: '#E0E7FF' },
};

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Spending per category for a 'YYYY-MM' month. Paid bills count automatically under "bills". */
export function spentByCat(expenses: Expense[], payments: BillPayment[], month = monthKey()) {
  const out: Partial<Record<BudgetCat, number>> = {};
  for (const e of expenses) if (e.date.startsWith(month)) out[e.cat] = (out[e.cat] ?? 0) + e.amount;
  for (const p of payments) if (p.paidOn.startsWith(month)) out.bills = (out.bills ?? 0) + p.amount;
  return out;
}

export const sum = (o: Partial<Record<string, number>>) => Object.values(o).reduce<number>((a, b) => a + (b ?? 0), 0);

/**
 * Month status against a limit.
 * - perDay: what's left, spread over the remaining days (today included)
 * - projection: linear extrapolation of the current pace to month end
 */
export function monthStatus(spent: number, limit: number | null, now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const day = now.getDate();
  const daysLeft = daysInMonth - day + 1;
  const projection = day > 0 ? (spent / day) * daysInMonth : spent;
  if (!limit) return { daysInMonth, daysLeft, projection, left: null, perDay: null, ratio: null, projectedOver: false };
  const left = limit - spent;
  return {
    daysInMonth, daysLeft, projection,
    left,
    perDay: Math.max(0, left) / daysLeft,
    ratio: spent / limit,
    projectedOver: projection > limit,
  };
}

/** Totals for the last n months (oldest first), expenses + paid bills. */
export function monthlyTotals(expenses: Expense[], payments: BillPayment[], n = 6, now = new Date()) {
  const out: { key: string; month: number; total: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(d);
    out.push({ key, month: d.getMonth(), total: sum(spentByCat(expenses, payments, key)) });
  }
  return out;
}
