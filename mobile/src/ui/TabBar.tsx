import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSequence, withSpring, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../data/types';
import { useT } from '../i18n';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Icon } from './kit';
import { MView, PressScale, SPRING } from './motion';
import { Txt } from './Txt';

const TABS: Record<string, { icon: [IconName, IconName]; label: 'today' | 'nutrition' | 'market' | 'budget' }> = {
  index: { icon: ['home-variant-outline', 'home-variant'], label: 'today' },
  nutrition: { icon: ['food-apple-outline', 'food-apple'], label: 'nutrition' },
  market: { icon: ['storefront-outline', 'storefront'], label: 'market' },
  budget: { icon: ['wallet-outline', 'wallet'], label: 'budget' },
};

function TabIcon({ focused, icon, badge }: { focused: boolean; icon: [IconName, IconName]; badge?: number }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (focused) s.value = withSequence(withSpring(1.22, SPRING), withSpring(1, SPRING));
  }, [focused, s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const c = useTheme();
  return (
    <MView style={a}>
      <Icon name={focused ? icon[1] : icon[0]} size={23} color={focused ? c[700] : '#A8A397'} />
      {!!badge && (
        <MView key={badge} entering={ZoomIn.springify()} className="absolute -right-2.5 -top-1.5 min-w-[18px] items-center rounded-full bg-rose-500 px-1">
          <Txt weight="bold" align="center" className="text-[10px] leading-4 text-white">{badge}</Txt>
        </MView>
      )}
    </MView>
  );
}

/** Floating tab bar with a sliding highlight, icon bounce and basket badge. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t, rtl } = useT();
  const insets = useSafeAreaInsets();
  const basketCount = useApp((s) => Object.keys(s.basket).length);
  const [w, setW] = useState(0);
  const n = state.routes.length;
  const itemW = w / n;
  const visual = rtl ? n - 1 - state.index : state.index;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(visual * itemW, SPRING); }, [visual, itemW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const routes = rtl ? [...state.routes].reverse() : state.routes;

  return (
    <View className="bg-sand-100 px-4" style={{ paddingBottom: Math.max(insets.bottom, 10), paddingTop: 6 }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        className="flex-row rounded-[28px] bg-white py-1.5"
        style={{ direction: 'ltr', maxWidth: 560, width: '100%', alignSelf: 'center', boxShadow: '0px 8px 28px rgba(26,25,20,0.12)' }}
      >
        {itemW > 0 && (
          <MView className="absolute bottom-1.5 top-1.5 rounded-[22px] bg-brand-50"
            style={[{ left: 4, width: itemW - 8 }, pill]} />
        )}
        {routes.map((route) => {
          const meta = TABS[route.name];
          if (!meta) return null;
          const focused = state.routes[state.index]?.key === route.key;
          return (
            <PressScale
              key={route.key}
              feedback="select"
              scaleTo={0.9}
              accessibilityState={{ selected: focused }}
              accessibilityLabel={t.tabs[meta.label]}
              onPress={() => {
                const ev = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !ev.defaultPrevented) navigateToTab(route.key);
              }}
              className="flex-1 items-center justify-center gap-0.5 py-1.5"
            >
              <TabIcon focused={focused} icon={meta.icon} badge={route.name === 'market' ? basketCount : undefined} />
              <Txt weight={focused ? 'bold' : 'semibold'} align="center" numberOfLines={1}
                className={`text-[11px] ${focused ? 'text-brand-800' : 'text-sand-400'}`}>
                {t.tabs[meta.label]}
              </Txt>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
