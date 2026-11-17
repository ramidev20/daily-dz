import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  Bill, BillPayment, Expense, ExpenseCat, Locale, MyPrices, PriceReport, Profile, QuranState, Routine, Task,
} from '../data/types';
import { deviceCurrency, deviceLocale } from '../lib/device';
import { addMonths, dayKey, uid } from '../lib/date';
import { round } from '../lib/calc';
import { DEFAULT_THEME, type ThemeId } from '../theme/themes';

export const MUSHAF_PAGES = 604;

/** Money fields are in the BASE currency (DZD); see lib/money.ts. */
export interface Settings {
  locale: Locale;
  theme: ThemeId;
  currency: string;                 // display currency code
  rateOverride: number | null;      // base per 1 display unit; null = indicative default
  dailyBudget: number;              // daily grocery budget
  monthlyBudget: number | null;     // overall monthly spending limit
  alertAt: number;                  // 0.7 / 0.8 / 0.9 of the monthly limit
  hotClimate: boolean;              // +500 ml water target
  waterOverrideMl: number | null;   // null = computed from profile/climate/season
  onboarded: boolean;
}

interface AppState {
  settings: Settings;
  profile: Profile;
  routines: Routine[];
  done: Record<string, string[]>;   // dayKey → routine ids completed
  water: Record<string, number>;    // dayKey → ml
  tasks: Task[];
  basket: Record<string, number>;   // productId → qty
  reports: PriceReport[];
  myPrices: MyPrices;
  quran: QuranState;
  bills: Bill[];
  payments: BillPayment[];
  expenses: Expense[];
  catLimits: Partial<Record<ExpenseCat | 'bills', number>>;

  setSettings: (s: Partial<Settings>) => void;
  setProfile: (p: Partial<Profile>) => void;
  toggleRoutine: (id: string, day?: string) => void;
  saveRoutine: (r: Omit<Routine, 'id'> & { id?: string }) => void;
  deleteRoutine: (id: string) => void;
  addWater: (ml: number) => void;
  addTask: (title: string) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  changeQty: (id: string, delta: number) => void;
  setQty: (id: string, qty: number) => void;
  addItems: (items: Record<string, number>) => void;
  clearBasket: () => void;
  addReport: (r: Omit<PriceReport, 'id' | 'at'>) => void;
  setMyPrice: (productId: string, dzd: number | null) => void;
  addQuranPages: (pages: number) => void;
  setQuran: (q: Partial<QuranState>) => void;
  saveBill: (b: Omit<Bill, 'id'> & { id?: string }) => void;
  deleteBill: (id: string) => void;
  payBill: (id: string, amount?: number) => void;
  saveExpense: (e: Omit<Expense, 'id'> & { id?: string }) => void;
  deleteExpense: (id: string) => void;
  setCatLimit: (cat: ExpenseCat | 'bills', amount: number | null) => void;
  checkoutBasket: (cost: number, note: string) => void;
  resetAll: () => void;
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const QURAN_ROUTINE: Routine = { id: 'r-quran', kind: 'quran', time: '06:00', days: ALL_DAYS };

const initial = () => ({
  settings: {
    locale: deviceLocale(), theme: DEFAULT_THEME, currency: deviceCurrency(), rateOverride: null,
    dailyBudget: 1500, monthlyBudget: null, alertAt: 0.8, hotClimate: false, waterOverrideMl: null, onboarded: false,
  } as Settings,
  profile: { name: '', sex: 'm', age: 27, heightCm: 176, weightKg: 75, activity: 'moderate', goal: 'maintain' } as Profile,
  routines: [
    QURAN_ROUTINE,                                                                 // after Fajr
    { id: 'r-water', kind: 'water', time: '08:00', days: ALL_DAYS },
    { id: 'r-read', kind: 'read', time: '07:15', days: ALL_DAYS },
    { id: 'r-groceries', kind: 'groceries', time: '09:30', days: [5] },          // Friday market
    { id: 'r-mealprep', kind: 'mealprep', time: '11:00', days: [5] },
    { id: 'r-gym', kind: 'gym', time: '18:00', days: [6, 1, 3] },                 // Sat / Mon / Wed
    { id: 'r-run', kind: 'run', time: '19:00', days: [0, 2, 4] },
    { id: 'r-sleep', kind: 'sleep', time: '23:00', days: ALL_DAYS },
  ] as Routine[],
  done: {} as Record<string, string[]>,
  water: {} as Record<string, number>,
  tasks: [] as Task[],
  basket: {} as Record<string, number>,
  reports: [] as PriceReport[],
  myPrices: {} as MyPrices,
  quran: { goal: 5, log: {}, position: 0, khatmas: 0 } as QuranState,
  bills: [] as Bill[],
  payments: [] as BillPayment[],
  expenses: [] as Expense[],
  catLimits: {} as Partial<Record<ExpenseCat | 'bills', number>>,
});

type Persisted = ReturnType<typeof initial>;

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...initial(),
      setSettings: (s) => set((st) => ({ settings: { ...st.settings, ...s } })),
      setProfile: (p) => set((st) => ({ profile: { ...st.profile, ...p } })),
      toggleRoutine: (id, day = dayKey()) =>
        set((st) => {
          const list = st.done[day] ?? [];
          return { done: { ...st.done, [day]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
        }),
      saveRoutine: (r) =>
        set((st) => {
          if (r.id && st.routines.some((x) => x.id === r.id)) {
            return { routines: st.routines.map((x) => (x.id === r.id ? { ...x, ...r, id: x.id } : x)) };
          }
          return { routines: [...st.routines, { ...r, id: r.id ?? uid() }] };
        }),
      deleteRoutine: (id) => set((st) => ({ routines: st.routines.filter((r) => r.id !== id) })),
      addWater: (ml) =>
        set((st) => {
          const k = dayKey();
          return { water: { ...st.water, [k]: Math.max(0, (st.water[k] ?? 0) + ml) } };
        }),
      addTask: (title) =>
        set((st) => ({ tasks: [{ id: uid(), title: title.trim(), done: false, createdAt: Date.now() }, ...st.tasks] })),
      toggleTask: (id) => set((st) => ({ tasks: st.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      deleteTask: (id) => set((st) => ({ tasks: st.tasks.filter((t) => t.id !== id) })),
      changeQty: (id, delta) =>
        set((st) => {
          const next = round(Math.max(0, (st.basket[id] ?? 0) + delta), 3);
          const { [id]: _, ...rest } = st.basket;
          return { basket: next > 0 ? { ...rest, [id]: next } : rest };
        }),
      setQty: (id, qty) =>
        set((st) => {
          const { [id]: _, ...rest } = st.basket;
          return { basket: qty > 0 ? { ...rest, [id]: round(qty, 3) } : rest };
        }),
      addItems: (items) =>
        set((st) => {
          const basket = { ...st.basket };
          for (const [id, q] of Object.entries(items)) basket[id] = round((basket[id] ?? 0) + q, 3);
          return { basket };
        }),
      clearBasket: () => set({ basket: {} }),
      addReport: (r) => set((st) => ({ reports: [{ ...r, id: uid(), at: Date.now() }, ...st.reports].slice(0, 200) })),

      setMyPrice: (productId, dzd) =>
        set((st) => {
          const { [productId]: _, ...rest } = st.myPrices;
          return { myPrices: dzd && dzd > 0 ? { ...rest, [productId]: round(dzd, 2) } : rest };
        }),

      addQuranPages: (pages) =>
        set((st) => {
          const k = dayKey();
          const today = Math.max(0, (st.quran.log[k] ?? 0) + pages);
          const applied = today - (st.quran.log[k] ?? 0);            // never go below 0 for the day
          let position = st.quran.position + applied;
          let khatmas = st.quran.khatmas;
          if (position >= MUSHAF_PAGES) { position -= MUSHAF_PAGES; khatmas += 1; }
          if (position < 0) {
            if (khatmas > 0) { position += MUSHAF_PAGES; khatmas -= 1; } else position = 0;
          }
          // Reaching the daily goal ticks the Quran routine(s) for today
          const quranIds = st.routines.filter((r) => r.kind === 'quran').map((r) => r.id);
          const doneToday = st.done[k] ?? [];
          const reached = today >= st.quran.goal;
          const nextDone = reached
            ? [...new Set([...doneToday, ...quranIds])]
            : doneToday.filter((id) => !quranIds.includes(id));
          return {
            quran: { ...st.quran, log: { ...st.quran.log, [k]: today }, position, khatmas },
            done: { ...st.done, [k]: nextDone },
          };
        }),
      setQuran: (q) => set((st) => ({ quran: { ...st.quran, ...q } })),

      saveBill: (b) =>
        set((st) => {
          if (b.id && st.bills.some((x) => x.id === b.id)) {
            return { bills: st.bills.map((x) => (x.id === b.id ? { ...x, ...b, id: x.id } : x)) };
          }
          return { bills: [...st.bills, { ...b, id: b.id ?? uid() }] };
        }),
      deleteBill: (id) => set((st) => ({ bills: st.bills.filter((b) => b.id !== id) })),
      payBill: (id, amount) =>
        set((st) => {
          const bill = st.bills.find((b) => b.id === id);
          if (!bill) return {};
          const payment: BillPayment = {
            id: uid(), billId: id, kind: bill.kind, amount: amount ?? bill.amount, paidOn: dayKey(), period: bill.due,
          };
          const next: Bill = bill.every === 0 ? { ...bill, archived: true } : { ...bill, due: addMonths(bill.due, bill.every) };
          return {
            bills: st.bills.map((b) => (b.id === id ? next : b)),
            payments: [payment, ...st.payments].slice(0, 500),
          };
        }),

      saveExpense: (e) =>
        set((st) => {
          if (e.id && st.expenses.some((x) => x.id === e.id)) {
            return { expenses: st.expenses.map((x) => (x.id === e.id ? { ...x, ...e, id: x.id } : x)) };
          }
          return { expenses: [{ ...e, id: e.id ?? uid() }, ...st.expenses].slice(0, 2000) };
        }),
      deleteExpense: (id) => set((st) => ({ expenses: st.expenses.filter((e) => e.id !== id) })),
      setCatLimit: (cat, amount) =>
        set((st) => {
          const { [cat]: _, ...rest } = st.catLimits;
          return { catLimits: amount && amount > 0 ? { ...rest, [cat]: amount } : rest };
        }),
      checkoutBasket: (cost, note) =>
        set((st) => ({
          expenses: cost > 0
            ? [{ id: uid(), cat: 'groceries' as const, amount: cost, date: dayKey(), note, source: 'basket' as const }, ...st.expenses]
            : st.expenses,
          basket: {},
        })),

      resetAll: () => set({ ...initial() }),
    }),
    {
      name: 'dz-routine',
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): Persisted => ({
        settings: s.settings, profile: s.profile, routines: s.routines, done: s.done, water: s.water, tasks: s.tasks,
        basket: s.basket, reports: s.reports, myPrices: s.myPrices, quran: s.quran, bills: s.bills, payments: s.payments,
        expenses: s.expenses, catLimits: s.catLimits,
      }),
      migrate: (state, version) => {
        const s = (state ?? {}) as Partial<Persisted>;
        if (version < 2 && s.routines && !s.routines.some((r) => r.kind === 'quran')) {
          s.routines = [QURAN_ROUTINE, ...s.routines];
        }
        if (version < 3 && s.settings) {
          // v3: wilaya removed; existing users were in Algerian dinars and French/Arabic.
          const { wilaya: _w, ...rest } = s.settings as Settings & { wilaya?: number };
          s.settings = { ...rest, currency: rest.currency ?? 'DZD' } as Settings;
        }
        if (version < 4) {
          // v4: one price per product. Keep the user's market price (else supermarket), drop the market setting.
          const old = (s.myPrices ?? {}) as unknown as Record<string, number | { souk?: number; supermarket?: number }>;
          s.myPrices = Object.fromEntries(Object.entries(old).flatMap(([id, v]) => {
            const n = typeof v === 'number' ? v : v?.souk ?? v?.supermarket;
            return n ? [[id, n]] : [];
          }));
          if (s.settings) {
            const { market: _m, ...rest } = s.settings as Settings & { market?: string };
            s.settings = rest as Settings;
          }
          if (s.reports) s.reports = s.reports.map(({ market: _m, ...r }: PriceReport & { market?: string }) => r);
        }
        return s as Persisted;
      },
      // Deep-merge nested objects so fields added in later versions get their defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Persisted>;
        return {
          ...current,
          ...p,
          settings: { ...current.settings, ...p.settings },
          profile: { ...current.profile, ...p.profile },
          quran: { ...current.quran, ...p.quran },
        };
      },
    },
  ),
);

/** True once AsyncStorage has been read: gate redirects on it to avoid onboarding flashes. */
export function useHydrated() {
  const [ok, setOk] = useState(useApp.persist.hasHydrated());
  useEffect(() => {
    const unsub = useApp.persist.onFinishHydration(() => setOk(true));
    setOk(useApp.persist.hasHydrated());
    return unsub;
  }, []);
  return ok;
}

// ───────────── Toast (ephemeral) ─────────────
interface ToastState { message: string | null; icon: 'check' | 'info'; key: number; show: (m: string, icon?: 'check' | 'info') => void; hide: () => void }
export const useToast = create<ToastState>((set) => ({
  message: null, icon: 'check', key: 0,
  show: (message, icon = 'check') => set((s) => ({ message, icon, key: s.key + 1 })),
  hide: () => set({ message: null }),
}));
