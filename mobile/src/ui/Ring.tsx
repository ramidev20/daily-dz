import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const ACircle = Animated.createAnimatedComponent(Circle);

/** Animated progress ring; progress 0..1 (clamped), draws clockwise from 12 o'clock. */
export function Ring({
  size = 72, stroke = 8, progress, color, track = '#E9E7DF', delay = 0, children,
}: { size?: number; stroke?: number; progress: number; color: string; track?: string; delay?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(Math.max(0, Math.min(1, progress)), { duration: 950, easing: Easing.out(Easing.cubic) }));
  }, [progress, delay, p]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${c} ${c}`} strokeLinecap="round" animatedProps={animatedProps}
        />
      </Svg>
      {children}
    </View>
  );
}
