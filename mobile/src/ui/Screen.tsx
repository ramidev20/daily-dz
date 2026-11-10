import { router } from 'expo-router';
import type { ReactElement, ReactNode } from 'react';
import { Platform, View, type RefreshControlProps } from 'react-native';
import Animated, {
  Extrapolation, FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../data/types';
import { useT } from '../i18n';
import { Icon } from './kit';
import { MView, PressScale } from './motion';
import { Txt } from './Txt';

/**
 * Tab screen: large title that fades out on scroll while a compact blurred-look bar fades in,
 * optional pull-to-refresh and floating action button. Centred max-width column on web/tablets.
 */
export function Screen({ title, subtitle, right, children, refreshControl, fab, back }: {
  title: string; subtitle?: ReactNode; right?: ReactNode; children: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
  fab?: { icon: IconName; label: string; onPress: () => void };
  /** Pushed (non-tab) screen: show a back button before the title */
  back?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { row, rtl } = useT();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });

  const bigTitle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, 60], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(y.value, [-80, 0, 80], [20, 0, -12], Extrapolation.CLAMP) },
      { scale: interpolate(y.value, [-120, 0], [1.08, 1], Extrapolation.CLAMP) },
    ],
  }));
  const bar = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [40, 80], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(y.value, [40, 80], [-6, 0], Extrapolation.CLAMP) }],
  }));

  return (
    <View className="flex-1 bg-sand-100">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: fab ? 110 : 32, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <MView entering={FadeIn.duration(350)} style={bigTitle} className={`${row} mb-5 items-center justify-between gap-3`}>
            {back && (
              <PressScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} scaleTo={0.88}
                accessibilityLabel="back" className="h-10 w-10 items-center justify-center rounded-full bg-white" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.08)' }}>
                <Icon name="chevron-left" size={24} color="#29271F" flip />
              </PressScale>
            )}
            <View className="flex-1">
              {typeof subtitle === 'string' ? <Txt weight="semibold" className="text-sm text-sand-500">{subtitle}</Txt> : subtitle}
              <Txt weight="black" className="text-[28px] leading-[40px] text-sand-900">{title}</Txt>
            </View>
            {right}
          </MView>
          {children}
        </View>
      </Animated.ScrollView>

      {/* Compact bar */}
      <MView pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + 8, paddingBottom: 10,
        backgroundColor: 'rgba(245,245,240,0.96)', borderBottomWidth: 1, borderColor: '#E9E7DF' }, bar]}>
        <Txt weight="bold" align="center" numberOfLines={1} className="px-16 text-base text-sand-900">{title}</Txt>
      </MView>

      {fab && (
        <MView entering={ZoomIn.delay(250).springify()} style={{ position: 'absolute', bottom: 18, [rtl ? 'left' : 'right']: 20 }}>
          <PressScale onPress={fab.onPress} feedback="medium" scaleTo={0.9} accessibilityLabel={fab.label}
            className={`${row} items-center gap-2 rounded-full bg-brand-800 px-5 py-3.5`}
            style={{ boxShadow: '0px 10px 24px rgba(0,0,0,0.25)' }}>
            <Icon name={fab.icon} size={22} color="#FFFFFF" />
            <Txt weight="bold" className="text-[15px] text-white">{fab.label}</Txt>
          </PressScale>
        </MView>
      )}
    </View>
  );
}

/** Header for modal / pushed screens: close (or back) + title + optional action. */
export function ModalHeader({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { row } = useT();
  return (
    <View className={`${row} items-center justify-between gap-3 px-5 pb-3`}
      style={{ paddingTop: Platform.OS === 'ios' && !back ? 16 : insets.top + 10 }}>
      <PressScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} scaleTo={0.88}
        accessibilityLabel="back" className="h-10 w-10 items-center justify-center rounded-full bg-white" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.08)' }}>
        <Icon name={back ? 'chevron-left' : 'close'} size={24} color="#29271F" flip={back} />
      </PressScale>
      <Txt weight="bold" align="center" numberOfLines={1} className="flex-1 text-base text-sand-900">{title}</Txt>
      <View className="min-w-10 items-end">{right}</View>
    </View>
  );
}

/** Centred max-width column for non-tab screens. */
export function Column({ children }: { children: ReactNode }) {
  return <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>{children}</View>;
}
