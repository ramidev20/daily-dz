import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { IconName } from '../data/types';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './kit';
import { MView, PressScale, SPRING } from './motion';
import { Txt } from './Txt';

/** Segmented control with a sliding pill. Mirrors order in RTL. */
export function Segmented<V extends string>({
  options, value, onChange, dark,
}: { options: { value: V; label: string; icon?: IconName }[]; value: V; onChange: (v: V) => void; dark?: boolean }) {
  const { rtl } = useT();
  const c = useTheme();
  const ordered = rtl ? [...options].reverse() : options;
  const idx = Math.max(0, ordered.findIndex((o) => o.value === value));
  const [w, setW] = useState(0);
  const itemW = w ? (w - 8) / ordered.length : 0;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(idx * itemW, SPRING); }, [idx, itemW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}
      className={`flex-row rounded-2xl p-1 ${dark ? 'bg-white/10' : 'bg-sand-200/70'}`} style={{ direction: 'ltr' }}>
      {itemW > 0 && (
        <MView style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: itemW, borderRadius: 12, backgroundColor: '#FFFFFF', boxShadow: '0px 1px 3px rgba(0,0,0,0.08)' }, pill]} />
      )}
      {ordered.map((o) => {
        const active = o.value === value;
        return (
          <PressScale key={o.value} onPress={() => onChange(o.value)} feedback="select" scaleTo={0.97}
            accessibilityState={{ selected: active }}
            className="flex-1 flex-row items-center justify-center gap-1.5 py-2">
            {o.icon && <Icon name={o.icon} size={16} color={active ? c[800] : dark ? c[100] : '#78746A'} />}
            <Txt weight={active ? 'bold' : 'semibold'} numberOfLines={1}
              className={`text-[13px] ${active ? 'text-brand-800' : dark ? 'text-brand-100' : 'text-sand-500'}`}>
              {o.label}
            </Txt>
          </PressScale>
        );
      })}
    </View>
  );
}
