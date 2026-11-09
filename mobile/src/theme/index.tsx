import { vars } from 'nativewind';
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { useApp } from '../store/app';
import { DEFAULT_THEME, THEMES, themeVars, type Scale } from './themes';

/** Hex palette of the active theme, for icons, gradients, SVG and anything not styled by className. */
export function useTheme(): Scale {
  const id = useApp((s) => s.settings.theme) ?? DEFAULT_THEME;
  return (THEMES[id] ?? THEMES[DEFAULT_THEME]).scale;
}

/** Injects --brand-* CSS variables so every `brand-*` Tailwind class follows the active theme. */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const id = useApp((s) => s.settings.theme) ?? DEFAULT_THEME;
  const style = useMemo(() => vars(themeVars(THEMES[id] ? id : DEFAULT_THEME)), [id]);
  return <View style={[{ flex: 1 }, style]}>{children}</View>;
}

export { SEMANTIC, THEMES, THEME_IDS, type ThemeId } from './themes';
