import type { BillEvery, BillKind, IconName } from './types';

/**
 * Bill categories with suggested providers and the usual billing rhythm in Algeria.
 * Sonelgaz household bills (electricity + gas) and water bills usually come quarterly.
 * Everything is editable per bill.
 */
export const BILL_META: Record<BillKind, { icon: IconName; bg: string; color: string; every: BillEvery; providers: string[] }> = {
  electricity: { icon: 'lightning-bolt', bg: '#FEF9C3', color: '#A16207', every: 3, providers: ['Sonelgaz'] },
  gas: { icon: 'fire', bg: '#FFEDD5', color: '#C2410C', every: 3, providers: ['Sonelgaz', 'Naftal (butane)'] },
  water: { icon: 'water-pump', bg: '#DBEAFE', color: '#1D4ED8', every: 3, providers: ['ADE', 'SEAAL', 'SEOR', 'SEACO'] },
  internet: { icon: 'wifi', bg: '#E0E7FF', color: '#4338CA', every: 1, providers: ['Algérie Télécom (Idoom)', 'Djezzy', 'Mobilis', 'Ooredoo'] },
  mobile: { icon: 'cellphone', bg: '#F3E8FF', color: '#7E22CE', every: 1, providers: ['Mobilis', 'Djezzy', 'Ooredoo'] },
  rent: { icon: 'home-city-outline', bg: '#F5F5F0', color: '#57534A', every: 1, providers: [] },
  insurance: { icon: 'shield-check-outline', bg: '#E0F2FE', color: '#0369A1', every: 12, providers: ['SAA', 'CAAT', 'CAAR', 'Alliance Assurances'] },
  tv: { icon: 'television-classic', bg: '#FCE7F3', color: '#BE185D', every: 1, providers: [] },
  school: { icon: 'school-outline', bg: '#ECFCCB', color: '#4D7C0F', every: 12, providers: [] },
  gym: { icon: 'dumbbell', bg: '#FFE4E6', color: '#BE123C', every: 1, providers: [] },
  other: { icon: 'receipt', bg: '#F5F5F0', color: '#57534A', every: 1, providers: [] },
};

export const BILL_KINDS = Object.keys(BILL_META) as BillKind[];

export const EVERY_OPTIONS: BillEvery[] = [1, 2, 3, 6, 12, 0];
