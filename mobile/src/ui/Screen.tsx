import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '../i18n';
import { Icon } from './kit';
import { MView, PressScale } from './motion';
import { Txt } from './Txt';

/** Tab screen: scrollable, large title header, centred max-width column on web/tablets. */
export function Screen({ title, subtitle, right, children }: { title: string; subtitle?: ReactNode; right?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { row } = useT();
  return (
    <View className="flex-1 bg-sand-100">
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 32, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <MView entering={FadeIn.duration(350)} className={`${row} mb-5 items-center justify-between gap-3`}>
            <View className="flex-1">
              {typeof subtitle === 'string' ? <Txt weight="semibold" className="text-sm text-sand-500">{subtitle}</Txt> : subtitle}
              <Txt weight="black" className="text-[28px] leading-[40px] text-sand-900">{title}</Txt>
            </View>
            {right}
          </MView>
          {children}
        </View>
      </ScrollView>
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
