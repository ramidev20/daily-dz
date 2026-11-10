import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type Locale = 'en' | 'fr' | 'ar' | 'de' | 'es' | 'ru' | 'ja' | 'zh' | 'tr';
export type Market = 'souk' | 'supermarket';
export type Unit = 'kg' | 'l' | 'piece' | 'pack';
export type Category =
  | 'fruits' | 'vegetables' | 'meat' | 'fish' | 'dairy' | 'grains' | 'legumes' | 'oils' | 'pantry' | 'household';

export interface Macros { kcal: number; protein: number; carbs: number; fat: number }

export interface Product {
  id: string;               // matches backend products.slug where they overlap
  cat: Category;
  icon: IconName;
  nameFr: string;
  nameAr: string;
  unit: Unit;
  step: number;             // basket stepper increment in `unit`
  gramsPerUnit: number;     // edible grams per 1 unit
  per100g: Macros;
  /** Demo reference prices (DZD per unit). null = not usually sold there. */
  demo: { souk: number | null; supermarket: number | null };
  volatility: number;       // daily demo noise amplitude; 0 = regulated/flat
}

export interface PricePoint { day: string; dzd: number }

export interface PriceQuote {
  dzd: number;
  /** manual = the user's own price; the others come from the market data */
  basis: 'manual' | 'demo' | 'override' | 'local' | 'national';
  stale?: boolean;
}

/** User-set prices: productId → per-market DZD per unit */
export type MyPrices = Record<string, Partial<Record<Market, number>>>;

export type RoutineKind = 'quran' | 'gym' | 'run' | 'water' | 'groceries' | 'mealprep' | 'read' | 'sleep' | 'custom';

export type BillKind =
  | 'electricity' | 'gas' | 'water' | 'internet' | 'mobile' | 'rent' | 'insurance' | 'tv' | 'school' | 'gym' | 'other';

/** Months between bills; 0 = one-off */
export type BillEvery = 0 | 1 | 2 | 3 | 6 | 12;

export interface Bill {
  id: string;
  kind: BillKind;
  label?: string;
  provider?: string;
  amount: number;           // DZD, expected amount of the next bill
  due: string;              // 'YYYY-MM-DD'
  every: BillEvery;
  archived?: boolean;       // paid one-off
}

export interface BillPayment { id: string; billId: string; kind: BillKind; amount: number; paidOn: string; period: string }

export type ExpenseCat =
  | 'groceries' | 'transport' | 'health' | 'leisure' | 'restaurant' | 'clothing' | 'education' | 'home' | 'charity' | 'other';

/** Amounts are stored in the base currency (see data/currencies.ts). */
export interface Expense { id: string; cat: ExpenseCat; amount: number; date: string; note?: string; source?: 'basket' | 'manual' }

export interface QuranState {
  goal: number;             // pages per day
  log: Record<string, number>; // dayKey → pages read
  position: number;         // current page in the mushaf (0–604)
  khatmas: number;          // completed readings
}

export interface Routine {
  id: string;
  kind: RoutineKind;
  title?: string;           // undefined → localized default for the kind
  time: string;             // 'HH:MM'
  days: number[];           // JS getDay(): 0 = Sunday … 6 = Saturday
}

export interface Task { id: string; title: string; done: boolean; createdAt: number }

export interface PriceReport { id: string; productId: string; market: Market; priceDzd: number; quantity: number; at: number }

export type Sex = 'm' | 'f';
export type Activity = 'low' | 'moderate' | 'high' | 'athlete';
export type Goal = 'cut' | 'maintain' | 'bulk';

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
}
