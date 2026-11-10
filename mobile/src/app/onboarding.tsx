import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import {
  Easing, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../data/types';
import { LANGUAGES, useT } from '../i18n';
import { useMoney } from '../lib/money';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Button, Icon } from '../ui/kit';
import { haptic, MView, PressScale, SPRING } from '../ui/motion';
import { Txt, useFont } from '../ui/Txt';

const SLIDES: { icon: IconName; accent: string; orbit: IconName[] }[] = [
  { icon: 'tag-multiple', accent: '#FFFFFF', orbit: ['storefront-outline', 'cart-outline', 'trending-down'] },
  { icon: 'food-apple', accent: '#FCD34D', orbit: ['egg', 'fish', 'seed'] },
  { icon: 'calendar-check', accent: '#93C5FD', orbit: ['star-crescent', 'dumbbell', 'receipt'] },
];

function Dot({ active }: { active: boolean }) {
  const w = useSharedValue(active ? 26 : 8);
  useEffect(() => { w.value = withSpring(active ? 26 : 8, SPRING); }, [active, w]);
  const a = useAnimatedStyle(() => ({ width: w.value }));
  return <MView style={[{ height: 8, borderRadius: 8, backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.3)' }, a]} />;
}

function Hero({ i }: { i: number }) {
  const slide = SLIDES[i]!;
  const float = useSharedValue(0);
  useEffect(() => {
    float.value = withRepeat(withSequence(withTiming(-8, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })), -1);
  }, [float]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));
  return (
    <View className="h-64 items-center justify-center">
      {/* Entrance and float live on separate views: a layout animation owns `transform` on its own view. */}
      <MView key={`h${i}`} entering={ZoomIn.springify().damping(11)}>
        <MView style={a}>
          <View className="h-36 w-36 items-center justify-center rounded-[44px] bg-white/10" style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
            <Icon name={slide.icon} size={72} color={slide.accent} />
          </View>
        </MView>
      </MView>
      {slide.orbit.map((ic, k) => {
        const pos = [{ top: 18, left: 30 }, { top: 40, right: 26 }, { bottom: 22, left: 64 }][k]!;
        return (
          <MView key={`${i}-${ic}`} entering={ZoomIn.delay(180 + k * 110).springify()} style={[{ position: 'absolute' }, pos]}>
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Icon name={ic} size={24} color="#FFFFFF" />
            </View>
          </MView>
        );
      })}
    </View>
  );
}

export default function Onboarding() {
  const { t, rtl, row } = useT();
  const insets = useSafeAreaInsets();
  const locale = useApp((s) => s.settings.locale);
  const name = useApp((s) => s.profile.name);
  const setSettings = useApp((s) => s.setSettings);
  const setProfile = useApp((s) => s.setProfile);
  const c = useTheme();
  const money = useMoney();
  const font = useFont();
  const lang = LANGUAGES.find((l) => l.id === locale);
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const slide = t.onboarding.slides[i]!;

  const finish = () => {
    setSettings({ onboarded: true });
    haptic('success');
    router.replace('/');
  };

  return (
    <LinearGradient colors={[c[950], c[900], c[700]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 20), paddingHorizontal: 24, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View className={`${row} items-center justify-between gap-4`}>
          <View className={`${row} gap-2`}>
            <PressScale onPress={() => router.push('/language')} feedback="select" accessibilityLabel={t.language.title}
              className={`${row} items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2`}>
              <Icon name="translate" size={16} color="#FFFFFF" />
              <Txt weight="semibold" className="text-sm text-white" style={{ fontFamily: undefined }}>{lang?.flag} {lang?.name}</Txt>
              <Icon name="chevron-down" size={16} color={c[100]} />
            </PressScale>
            <PressScale onPress={() => router.push('/currency')} feedback="select" accessibilityLabel={t.currency.title}
              className={`${row} items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2`}>
              <Txt weight="semibold" className="text-sm text-white">{money.currency.flag} {money.currency.code}</Txt>
              <Icon name="chevron-down" size={16} color={c[100]} />
            </PressScale>
          </View>
          {!last && (
            <PressScale onPress={() => setI(SLIDES.length - 1)} feedback="select" hitSlop={10}>
              <Txt weight="semibold" className="text-sm text-brand-100">{t.onboarding.skip}</Txt>
            </PressScale>
          )}
        </View>

        <View className="flex-1 justify-center">
          <Hero i={i} />
          <MView key={`t${i}-${locale}`} entering={FadeInDown.delay(120).springify().damping(16)}>
            <Txt weight="black" align="center" className="text-[30px] leading-[44px] text-white">{slide.title}</Txt>
            <Txt align="center" className="mt-3 text-base leading-7 text-brand-100">{slide.text}</Txt>
          </MView>
          {last && (
            <MView entering={FadeInUp.delay(250).springify()} className="mt-8">
              <View className={`${row} items-center gap-2 rounded-2xl bg-white/10 px-4`} style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
                <Icon name="account-outline" size={20} color={c[200]} />
                <TextInput value={name} onChangeText={(n) => setProfile({ name: n })} placeholder={t.onboarding.namePh}
                  placeholderTextColor="rgba(255,255,255,0.5)" returnKeyType="done" onSubmitEditing={finish}
                  style={{ flex: 1, color: '#FFFFFF', fontSize: 16, ...font('semibold'), paddingVertical: 14, textAlign: rtl ? 'right' : 'left' }} />
              </View>
            </MView>
          )}
        </View>

        <View className="flex-row items-center justify-center gap-2 pb-6" style={{ direction: rtl ? 'rtl' : 'ltr' }}>
          {SLIDES.map((_, k) => <Dot key={k} active={k === i} />)}
        </View>
        <Button variant="light" label={last ? t.onboarding.start : t.onboarding.next} icon={last ? 'rocket-launch-outline' : undefined}
          onPress={() => (last ? finish() : setI(i + 1))} />
      </View>
    </LinearGradient>
  );
}
