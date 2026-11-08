import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Locale, Market, PriceReport, Profile, Routine, Task } from '../data/types';
import { dayKey, uid } from '../lib/date';
import { round } from '../lib/calc';

export interface Settings {
  locale: Locale;
  wilaya: number;
  market: Market;
  dailyBudget: number;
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
  resetAll: () => void;
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const initial = () => ({
  settings: { locale: 'fr', wilaya: 16, market: 'souk', dailyBudget: 1500, waterOverrideMl: null, onboarded: false } as Settings,
  profile: { name: '', sex: 'm', age: 27, heightCm: 176, weightKg: 75, activity: 'moderate', goal: 'maintain' } as Profile,
  routines: [
    { id: 'r-water', kind: 'water', time: '08:00', days: ALL_DAYS },
    { id: 'r-read', kind: 'read', time: '07:15', days: ALL_DAYS },
    { id: 'r-groceries', kind: 'groceries', time: '09:30', days: [5] },          // Friday market
    { id: 'r-mealprep', kind: 'mealprep', time: '11:00', days: [5] },
    { id: 'r-gym', kind: 'gym', time: '18:00', days: [6, 1, 3] },                 // Sat / Mon / Wed
    { id: 'r-run', kind: 'run', time: '19:00', days: [0, 2, 4] },
    { id: 'r-sleep', kind: 'sleep', time: '23:00', days: ALL_DAYS },
  ] as Routine[],
  done: {},
  water: {},
  tasks: [] as Task[],
  basket: {},
  reports: [] as PriceReport[],
});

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
      resetAll: () => set({ ...initial() }),
    }),
    {
      name: 'dz-routine',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ settings, profile, routines, done, water, tasks, basket, reports }) =>
        ({ settings, profile, routines, done, water, tasks, basket, reports }),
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
