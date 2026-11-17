import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps, type ViewProps } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { IconName } from '../data/types';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { MView, PressScale } from './motion';
import { Txt, useFont } from './Txt';

export const SHADOW = { boxShadow: '0px 1px 3px rgba(17,24,39,0.06), 0px 8px 24px rgba(17,24,39,0.08)' } as const;

export function Icon({ name, size = 20, color = '#3F3C35', flip }: { name: IconName; size?: number; color?: string; flip?: boolean }) {
  const { rtl } = useT();
  return (
    <MaterialCommunityIcons name={name} size={size} color={color}
      style={flip && rtl ? { transform: [{ scaleX: -1 }] } : undefined} />
  );
}

export function Card({ className = '', style, children, ...rest }: ViewProps & { className?: string }) {
  return (
    <View {...rest} className={`rounded-3xl bg-white p-3.5 ${className}`} style={[SHADOW, style]}>
      {children}
    </View>
  );
}

export function IconBubble({ icon, bg, color, size = 44, iconSize }: { icon: IconName; bg: string; color: string; size?: number; iconSize?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: bg }} className="items-center justify-center">
      <Icon name={icon} size={iconSize ?? size * 0.5} color={color} />
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { row } = useT();
  return (
    <View className={`${row} mb-2 mt-5 items-center justify-between`}>
      <Txt weight="bold" className="text-base text-sand-900">{title}</Txt>
      {action && (
        <PressScale onPress={onAction} hitSlop={8} feedback="select">
          <Txt weight="semibold" className="text-sm text-brand-700">{action}</Txt>
        </PressScale>
      )}
    </View>
  );
}

const TONES = {
  brand: 'bg-brand-50 text-brand-800',
  green: 'bg-green-50 text-green-800',
  red: 'bg-rose-50 text-rose-700',
  amber: 'bg-amber-50 text-amber-800',
  blue: 'bg-sky-50 text-sky-800',
  gray: 'bg-sand-100 text-sand-600',
  white: 'bg-white/20 text-white',
} as const;

export function Badge({ label, tone = 'gray', icon }: { label: string; tone?: keyof typeof TONES; icon?: IconName }) {
  const { row } = useT();
  const c = useTheme();
  const [bg, fg] = TONES[tone].split(' ') as [string, string];
  const iconColor = { brand: c[800], green: '#166534', red: '#BE123C', amber: '#92400E', blue: '#075985', gray: '#57534A', white: '#FFFFFF' }[tone];
  return (
    <View className={`${row} items-center gap-1 self-start rounded-full px-2 py-0.5 ${bg}`}>
      {icon && <Icon name={icon} size={12} color={iconColor} />}
      <Txt weight="semibold" className={`text-[11px] ${fg}`}>{label}</Txt>
    </View>
  );
}

export function Chip({ label, icon, active, onPress }: { label: string; icon?: IconName; active: boolean; onPress: () => void }) {
  const { row } = useT();
  return (
    <PressScale onPress={onPress} feedback="select"
      className={`${row} items-center gap-1.5 rounded-full border px-3.5 py-2 ${active ? 'border-brand-800 bg-brand-800' : 'border-sand-200 bg-white'}`}>
      {icon && <Icon name={icon} size={16} color={active ? '#FFFFFF' : '#78746A'} />}
      <Txt weight="semibold" className={`text-sm ${active ? 'text-white' : 'text-sand-600'}`}>{label}</Txt>
    </PressScale>
  );
}

export function ProgressBar({ value, color, track = '#E9E7DF', height = 8 }: { value: number; color?: string; track?: string; height?: number }) {
  const { rtl } = useT();
  const c = useTheme();
  color ??= c[500];
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(1, value)) * 100, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [value, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden', flexDirection: rtl ? 'row-reverse' : 'row' }}>
      <MView style={[{ height, backgroundColor: color, borderRadius: height }, a]} />
    </View>
  );
}

export function Field({ icon, className = '', style, suffix, ...rest }: TextInputProps & { icon?: IconName; className?: string; suffix?: string }) {
  const { rtl, row } = useT();
  const font = useFont();
  return (
    <View className={`${row} items-center gap-2 rounded-2xl border border-sand-200 bg-white px-4 ${className}`}>
      {icon && <Icon name={icon} size={20} color="#A8A397" />}
      <TextInput
        placeholderTextColor="#A8A397"
        {...rest}
        style={[{ flex: 1, paddingVertical: 12, fontSize: 16, ...font('medium'), color: '#1A1914', textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' }, style]}
      />
      {suffix && <Txt weight="semibold" className="text-sm text-sand-500">{suffix}</Txt>}
    </View>
  );
}

export function Stepper({ onMinus, onPlus, canMinus, label, dark }: { onMinus: () => void; onPlus: () => void; canMinus: boolean; label?: ReactNode; dark?: boolean }) {
  const { row } = useT();
  const c = useTheme();
  const btn = 'h-9 w-9 items-center justify-center rounded-full';
  return (
    <View className={`${row} items-center gap-2`}>
      <PressScale onPress={onMinus} disabled={!canMinus} hitSlop={6} accessibilityLabel="−" scaleTo={0.85}
        className={`${btn} ${dark ? 'bg-white/15' : 'bg-sand-100'}`}>
        <Icon name="minus" size={18} color={dark ? '#FFFFFF' : '#3F3C35'} />
      </PressScale>
      {label}
      <PressScale onPress={onPlus} hitSlop={6} accessibilityLabel="+" scaleTo={0.85} className={`${btn} ${dark ? 'bg-white' : 'bg-brand-800'}`}>
        <Icon name="plus" size={18} color={dark ? c[800] : '#FFFFFF'} />
      </PressScale>
    </View>
  );
}

export function EmptyState({ icon, title, sub, action, onAction }: { icon: IconName; title: string; sub?: string; action?: string; onAction?: () => void }) {
  const c = useTheme();
  return (
    <View className="items-center px-6 py-10">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-brand-50">
        <Icon name={icon} size={38} color={c[700]} />
      </View>
      <Txt weight="bold" align="center" className="text-lg text-sand-900">{title}</Txt>
      {sub && <Txt align="center" className="mt-1 text-sm text-sand-500">{sub}</Txt>}
      {action && (
        <PressScale onPress={onAction} className="mt-5 rounded-full bg-brand-800 px-6 py-3">
          <Txt weight="bold" className="text-white">{action}</Txt>
        </PressScale>
      )}
    </View>
  );
}

export function Button({ label, icon, onPress, variant = 'primary', disabled, className = '' }: {
  label: string; icon?: IconName; onPress: () => void; variant?: 'primary' | 'ghost' | 'danger' | 'light'; disabled?: boolean; className?: string;
}) {
  const { row } = useT();
  const c = useTheme();
  const styles = {
    primary: ['bg-brand-800', 'text-white', '#FFFFFF'],
    ghost: ['bg-sand-100', 'text-sand-800', '#29271F'],
    danger: ['bg-rose-50', 'text-rose-700', '#BE123C'],
    light: ['bg-white', 'text-brand-800', c[800]],
  }[variant];
  return (
    <PressScale onPress={onPress} disabled={disabled} feedback={variant === 'primary' ? 'medium' : 'light'}
      className={`${row} items-center justify-center gap-2 rounded-2xl px-5 py-3.5 ${styles[0]} ${className}`}>
      {icon && <Icon name={icon} size={20} color={styles[2]} />}
      <Txt weight="bold" className={`text-base ${styles[1]}`}>{label}</Txt>
    </PressScale>
  );
}
