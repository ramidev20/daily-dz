import type { IconName, RoutineKind } from './types';

export const KIND_META: Record<RoutineKind, { icon: IconName; bg: string; color: string }> = {
  gym: { icon: 'dumbbell', bg: '#FFEDD5', color: '#C2410C' },
  run: { icon: 'run-fast', bg: '#E0F2FE', color: '#0369A1' },
  water: { icon: 'water', bg: '#DBEAFE', color: '#1D4ED8' },
  groceries: { icon: 'cart-outline', bg: '#FEF3C7', color: '#B45309' },
  mealprep: { icon: 'pot-steam-outline', bg: '#FFE4E6', color: '#BE123C' },
  read: { icon: 'book-open-page-variant-outline', bg: '#EDE9FE', color: '#6D28D9' },
  sleep: { icon: 'weather-night', bg: '#E0E7FF', color: '#4338CA' },
  custom: { icon: 'star-four-points-outline', bg: '#D1FAE5', color: '#047857' },
};

export const KINDS = Object.keys(KIND_META) as RoutineKind[];
