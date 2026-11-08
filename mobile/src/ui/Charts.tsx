import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';
import type { PricePoint } from '../data/types';
import { MView } from './motion';

function scale(values: number[], w: number, h: number, pad = 4) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values.map((v, i) => ({
    x: values.length === 1 ? w / 2 : (i / (values.length - 1)) * w,
    y: pad + (1 - (v - min) / span) * (h - pad * 2),
  }));
}

export function Sparkline({ data, width = 72, height = 28, color }: { data: PricePoint[]; width?: number; height?: number; color: string }) {
  if (data.length < 2) return <View style={{ width, height }} />;
  const pts = scale(data.map((d) => d.dzd), width, height);
  return (
    <Svg width={width} height={height}>
      <Polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Area chart that "draws" left → right on mount / data change. Charts stay LTR (time flows left to right). */
export function AreaChart({ data, height = 160, color = '#047857', id = 'area' }: { data: PricePoint[]; height?: number; color?: string; id?: string }) {
  const [w, setW] = useState(0);
  const reveal = useSharedValue(0);
  useEffect(() => {
    reveal.value = 0;
    reveal.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [data, reveal]);
  const clip = useAnimatedStyle(() => ({ width: w * reveal.value }));

  const values = data.map((d) => d.dzd);
  const pts = w && values.length > 1 ? scale(values, w, height, 10) : [];
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = pts.length ? `${line} L${w},${height} L0,${height} Z` : '';
  const last = pts[pts.length - 1];

  return (
    <View style={{ height, direction: 'ltr' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && pts.length > 0 && (
        <MView style={[{ height, overflow: 'hidden' }, clip]}>
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.28} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={area} fill={`url(#${id})`} />
            <Path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            {last && <Circle cx={last.x - 1} cy={last.y} r={4.5} fill="#FFFFFF" stroke={color} strokeWidth={2.5} />}
          </Svg>
        </MView>
      )}
    </View>
  );
}

/** Horizontal bar that grows to `value` (0..1). */
export function GrowBar({ value, color, delay = 0 }: { value: number; color: string; delay?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => { v.value = withTiming(value, { duration: 800, easing: Easing.out(Easing.cubic) }); }, delay);
    return () => clearTimeout(t);
  }, [value, delay, v]);
  const a = useAnimatedStyle(() => ({ width: `${Math.max(4, v.value * 100)}%` }));
  return (
    <View className="h-3 overflow-hidden rounded-full bg-sand-100">
      <MView style={[{ height: 12, borderRadius: 12, backgroundColor: color }, a]} />
    </View>
  );
}
