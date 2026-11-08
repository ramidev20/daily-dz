import { Text, type TextProps } from 'react-native';
import { useT } from '../i18n';

export const FONT = {
  regular: 'Cairo_400Regular',
  medium: 'Cairo_500Medium',
  semibold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  black: 'Cairo_800ExtraBold',
} as const;

export type Weight = keyof typeof FONT;

/**
 * App text: Cairo covers Latin + Arabic. Alignment is logical (`start`/`end`) so it mirrors in Arabic.
 * Don't use text-left/right/center classes on it; use `align`.
 */
export function Txt({
  weight = 'regular', align = 'start', style, ...rest
}: TextProps & { weight?: Weight; align?: 'start' | 'end' | 'center'; className?: string }) {
  const { rtl } = useT();
  const textAlign = align === 'center' ? 'center' : (align === 'end') !== rtl ? 'right' : 'left';
  return <Text {...rest} style={[{ fontFamily: FONT[weight], textAlign, writingDirection: rtl ? 'rtl' : 'ltr' }, style]} />;
}
