import { Text, type TextProps, type TextStyle } from 'react-native';
import { usesSystemFont, useT } from '../i18n';

export const FONT = {
  regular: 'Cairo_400Regular',
  medium: 'Cairo_500Medium',
  semibold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  black: 'Cairo_800ExtraBold',
} as const;

export type Weight = keyof typeof FONT;

const SYSTEM_WEIGHT: Record<Weight, TextStyle['fontWeight']> = {
  regular: '400', medium: '500', semibold: '600', bold: '700', black: '800',
};

/**
 * Font style for a weight in the current language. Cairo covers Latin + Arabic; Cyrillic and CJK
 * use the platform font (so glyphs and weights stay consistent).
 */
export function useFont() {
  const { locale } = useT();
  const system = usesSystemFont(locale);
  return (weight: Weight): TextStyle => (system ? { fontWeight: SYSTEM_WEIGHT[weight] } : { fontFamily: FONT[weight] });
}

/**
 * App text. Alignment is logical (`start`/`end`) so it mirrors in Arabic.
 * Don't use text-left/right/center classes on it; use `align`.
 */
export function Txt({
  weight = 'regular', align = 'start', style, ...rest
}: TextProps & { weight?: Weight; align?: 'start' | 'end' | 'center'; className?: string }) {
  const { rtl } = useT();
  const font = useFont();
  const textAlign = align === 'center' ? 'center' : (align === 'end') !== rtl ? 'right' : 'left';
  return <Text {...rest} style={[font(weight), { textAlign, writingDirection: rtl ? 'rtl' : 'ltr' }, style]} />;
}
