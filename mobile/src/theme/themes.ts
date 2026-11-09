export type ThemeId = 'indigo' | 'ocean' | 'sahara' | 'berry' | 'emerald';
export type Shade = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;
export type Scale = Record<Shade, string>;

export const THEMES: Record<ThemeId, { fr: string; ar: string; scale: Scale }> = {
  indigo: {
    fr: 'Nuit', ar: 'ليل',
    scale: { 50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 300: '#A5B4FC', 400: '#818CF8', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA', 800: '#3730A3', 900: '#312E81', 950: '#1E1B4B' },
  },
  ocean: {
    fr: 'Océan', ar: 'محيط',
    scale: { 50: '#EFF8FF', 100: '#DBEFFE', 200: '#BFE3FE', 300: '#93D0FD', 400: '#60B4FA', 500: '#3B94F6', 600: '#2577EB', 700: '#1D61D8', 800: '#1E4FAF', 900: '#1E448A', 950: '#172A54' },
  },
  sahara: {
    fr: 'Sahara', ar: 'صحراء',
    scale: { 50: '#FFF6ED', 100: '#FFEAD4', 200: '#FED1A8', 300: '#FDB071', 400: '#FB8438', 500: '#F96312', 600: '#EA4908', 700: '#C23509', 800: '#9A2B10', 900: '#7C2610', 950: '#431006' },
  },
  berry: {
    fr: 'Grenade', ar: 'رمان',
    scale: { 50: '#FFF1F3', 100: '#FFE4E8', 200: '#FECDD6', 300: '#FDA4B4', 400: '#FB7190', 500: '#F43F6B', 600: '#E11D57', 700: '#BE1249', 800: '#9F1243', 900: '#881340', 950: '#4C051F' },
  },
  emerald: {
    fr: 'Émeraude', ar: 'زمرّد',
    scale: { 50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 300: '#6EE7B7', 400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857', 800: '#065F46', 900: '#064E3B', 950: '#022C22' },
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const DEFAULT_THEME: ThemeId = 'indigo';

/** '#4F46E5' → '79 70 229' (the format Tailwind's `rgb(var(--x) / <alpha-value>)` expects) */
const toRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

export const themeVars = (id: ThemeId) =>
  Object.fromEntries(Object.entries(THEMES[id].scale).map(([shade, hex]) => [`--brand-${shade}`, toRgb(hex)]));

/** Fixed, theme-independent meaning colours. */
export const SEMANTIC = {
  up: '#E11D48',        // price went up (bad)
  down: '#16A34A',      // price went down (good)
  flat: '#A8A397',
  kcal: '#F97316',
  protein: '#0EA5E9',
  carbs: '#F59E0B',
  fat: '#F43F5E',
  success: '#16A34A',
  danger: '#E11D48',
  water: '#2563EB',
  gold: '#B7791F',
} as const;
