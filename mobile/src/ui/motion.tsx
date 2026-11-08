import * as Haptics from 'expo-haptics';
import { cssInterop } from 'nativewind';
import type { ReactNode } from 'react';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

// Let NativeWind `className` style Reanimated components.
cssInterop(Animated.View, { className: 'style' });
const APressable = Animated.createAnimatedComponent(Pressable);
cssInterop(APressable, { className: 'style' });

export const MView = Animated.View;

export const SPRING = { damping: 16, stiffness: 220, mass: 0.6 };

/** Staggered entrance for list/card i. */
export const enter = (i = 0) => FadeInDown.delay(Math.min(i, 10) * 55).springify().damping(18).stiffness(170);

type HapticKind = 'light' | 'medium' | 'select' | 'success' | false;

export function haptic(kind: HapticKind) {
  if (!kind || Platform.OS === 'web') return;
  const p =
    kind === 'select' ? Haptics.selectionAsync()
    : kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  p.catch(() => {});
}

/** Pressable that springs down on touch and fires a haptic. */
export function PressScale({
  children, onPress, className, style, scaleTo = 0.96, feedback = 'light', disabled, ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode; className?: string; style?: StyleProp<ViewStyle>; scaleTo?: number; feedback?: HapticKind;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: disabled ? 0.45 : 1 }));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      onPressIn={(e) => { s.value = withSpring(scaleTo, SPRING); rest.onPressIn?.(e); }}
      onPressOut={(e) => { s.value = withSpring(1, SPRING); rest.onPressOut?.(e); }}
      onPress={(e) => { haptic(feedback); onPress?.(e); }}
      className={className}
      style={[a, style]}
    >
      {children}
    </APressable>
  );
}
