import { create } from 'zustand';

export type MarketView = 'prices' | 'basket';

/** Remembers the Shopping tab's last sub-view while the app is open. */
export const useMarketView = create<{ view: MarketView; setView: (v: MarketView) => void }>((set) => ({
  view: 'prices',
  setView: (view) => set({ view }),
}));
