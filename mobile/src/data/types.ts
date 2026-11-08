import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type Locale = 'fr' | 'ar';
export type Market = 'souk' | 'supermarket';
export type Unit = 'kg' | 'l' | 'piece' | 'pack';
export type Category = 'grains' | 'meat' | 'fish' | 'dairy' | 'legumes' | 'vegetables' | 'fruits' | 'oils';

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
  basis: 'demo' | 'override' | 'local' | 'national';
  stale?: boolean;
}

export type RoutineKind = 'gym' | 'run' | 'water' | 'groceries' | 'mealprep' | 'read' | 'sleep' | 'custom';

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
