import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { WILAYA_BY_CODE } from '../../data/catalog';
import { API_URL } from '../../data/prices';
import { KIND_META } from '../../data/routines';
import { useT } from '../../i18n';
import { waterTarget } from '../../lib/calc';
import { formatDzd, formatLiters } from '../../lib/format';
import { useApp } from '../../store/app';
import { useTheme } from '../../theme';
import { activeBills } from '../../lib/bills';
import { ThemePicker } from '../../ui/ThemePicker';
import { Button, Card, Icon, IconBubble, SectionTitle, SHADOW, Stepper } from '../../ui/kit';
import { enter, haptic, MView, PressScale } from '../../ui/motion';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { SourceBadge } from '../../ui/SourceBadge';
import { FONT, Txt } from '../../ui/Txt';

function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  const { row } = useT();
  return (
    <View className={`${row} items-center justify-between gap-3 py-3 ${last ? '' : 'border-b border-sand-100'}`}>
      <Txt weight="semibold" className="text-[15px] text-sand-700">{label}</Txt>
      {children}
    </View>
  );
}

function Value({ children }: { children: ReactNode }) {
  return <Txt weight="black" align="center" className="min-w-[64px] text-base text-sand-900">{children}</Txt>;
}

export default function ProfileScreen() {
  const { t, row, rtl, locale } = useT();
  const profile = useApp((s) => s.profile);
  const settings = useApp((s) => s.settings);
  const routines = useApp((s) => s.routines);
  const reports = useApp((s) => s.reports);
  const setProfile = useApp((s) => s.setProfile);
  const setSettings = useApp((s) => s.setSettings);
  const resetAll = useApp((s) => s.resetAll);
  const bills = useApp((s) => s.bills);
  const myPrices = useApp((s) => s.myPrices);
  const c = useTheme();
  const [confirmReset, setConfirmReset] = useState(false);
  const w = WILAYA_BY_CODE[settings.wilaya];
  const autoWater = waterTarget(profile, w);
  const water = settings.waterOverrideMl ?? autoWater;

  return (
    <Screen title={t.profile.title}>
      {/* Identity */}
      <MView entering={enter(0)}>
        <LinearGradient colors={[c[950], c[800], c[600]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 28, padding: 20, ...SHADOW }}>
          <View className={`${row} items-center gap-4`}>
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 bg-white/15">
              <Txt weight="black" className="text-2xl text-white">{(profile.name || '·').slice(0, 1).toUpperCase()}</Txt>
            </View>
            <View className="flex-1">
              <TextInput
                value={profile.name}
                onChangeText={(name) => setProfile({ name })}
                placeholder={t.profile.namePh}
                placeholderTextColor="rgba(255,255,255,0.5)"
                style={{ color: '#FFFFFF', fontSize: 22, fontFamily: FONT.black, paddingVertical: 2, textAlign: rtl ? 'right' : 'left' }}
              />
              <PressScale onPress={() => router.push('/wilaya')} feedback="select" className={`${row} items-center gap-1 self-start`}>
                <Icon name="map-marker" size={14} color={c[200]} />
                <Txt weight="semibold" className="text-sm text-brand-100">{w ? (rtl ? w.ar : w.fr) : settings.wilaya}</Txt>
              </PressScale>
            </View>
          </View>
        </LinearGradient>
      </MView>

      <SectionTitle title={t.profile.appearance} />
      <MView entering={enter(1)}>
        <Card><ThemePicker /></Card>
      </MView>

      <SectionTitle title={t.profile.shortcuts} />
      <MView entering={enter(1)}>
        <Card className="py-1">
          {([
            ['receipt', t.bills.title, String(activeBills(bills).length), '/bills'],
            ['pencil-outline', t.adjust.title, t.profile.myPrices(Object.keys(myPrices).length), '/prices'],
          ] as const).map(([icon, label, value, href], i) => (
            <PressScale key={href} onPress={() => router.push(href)} feedback="select" scaleTo={0.98}
              className={`${row} items-center gap-3 py-3 ${i === 0 ? 'border-b border-sand-100' : ''}`}>
              <IconBubble icon={icon} bg={c[50]} color={c[700]} size={38} />
              <Txt weight="bold" className="flex-1 text-[15px] text-sand-900">{label}</Txt>
              <Txt weight="semibold" className="text-sm text-sand-500">{value}</Txt>
              <Icon name="chevron-right" size={20} color="#A8A397" flip />
            </PressScale>
          ))}
        </Card>
      </MView>

      <SectionTitle title={t.profile.preferences} />
      <MView entering={enter(1)}>
        <Card className="gap-3 py-3">
          <Txt weight="semibold" className="text-[15px] text-sand-700">{t.profile.language}</Txt>
          <Segmented value={settings.locale} onChange={(l) => { setSettings({ locale: l }); haptic('select'); }}
            options={[{ value: 'fr', label: 'Français', icon: 'alpha-f-circle-outline' }, { value: 'ar', label: 'العربية', icon: 'abjad-arabic' }]} />
          <Txt weight="semibold" className="mt-1 text-[15px] text-sand-700">{t.profile.market}</Txt>
          <Segmented value={settings.market} onChange={(m) => setSettings({ market: m })}
            options={[{ value: 'souk', label: t.markets.souk, icon: 'storefront-outline' }, { value: 'supermarket', label: t.markets.supermarket, icon: 'cart-outline' }]} />
          <View className="mt-1">
            <Row label={t.profile.wilaya}>
              <PressScale onPress={() => router.push('/wilaya')} feedback="select" className={`${row} items-center gap-1`}>
                <Txt weight="bold" className="text-[15px] text-brand-800">{w ? (rtl ? w.ar : w.fr) : settings.wilaya}</Txt>
                <Icon name="chevron-right" size={20} color={c[700]} flip />
              </PressScale>
            </Row>
            <Row label={t.profile.budget} last>
              <Stepper canMinus={settings.dailyBudget > 100}
                onMinus={() => setSettings({ dailyBudget: Math.max(0, settings.dailyBudget - 100) })}
                onPlus={() => setSettings({ dailyBudget: settings.dailyBudget + 100 })}
                label={<Value>{formatDzd(settings.dailyBudget, locale)}</Value>} />
            </Row>
          </View>
        </Card>
      </MView>

      <SectionTitle title={t.profile.body} />
      <MView entering={enter(2)}>
        <Card className="gap-3 py-3">
          <Segmented value={profile.sex} onChange={(sex) => setProfile({ sex })}
            options={[{ value: 'm', label: t.profile.sex.m, icon: 'gender-male' }, { value: 'f', label: t.profile.sex.f, icon: 'gender-female' }]} />
          <View>
            <Row label={t.profile.age}>
              <Stepper canMinus={profile.age > 14} onMinus={() => setProfile({ age: profile.age - 1 })} onPlus={() => setProfile({ age: Math.min(99, profile.age + 1) })}
                label={<Value>{profile.age} {t.profile.years}</Value>} />
            </Row>
            <Row label={t.profile.height}>
              <Stepper canMinus={profile.heightCm > 120} onMinus={() => setProfile({ heightCm: profile.heightCm - 1 })} onPlus={() => setProfile({ heightCm: Math.min(230, profile.heightCm + 1) })}
                label={<Value>{profile.heightCm} cm</Value>} />
            </Row>
            <Row label={t.profile.weight} last>
              <Stepper canMinus={profile.weightKg > 35} onMinus={() => setProfile({ weightKg: Math.round((profile.weightKg - 0.5) * 10) / 10 })}
                onPlus={() => setProfile({ weightKg: Math.min(250, Math.round((profile.weightKg + 0.5) * 10) / 10) })}
                label={<Value>{profile.weightKg} kg</Value>} />
            </Row>
          </View>
          <Txt weight="semibold" className="text-[15px] text-sand-700">{t.profile.activity}</Txt>
          <Segmented value={profile.activity} onChange={(activity) => setProfile({ activity })}
            options={(['low', 'moderate', 'high', 'athlete'] as const).map((a) => ({ value: a, label: t.profile.activities[a] }))} />
          <Txt weight="semibold" className="text-[15px] text-sand-700">{t.profile.goal}</Txt>
          <Segmented value={profile.goal} onChange={(goal) => setProfile({ goal })}
            options={(['cut', 'maintain', 'bulk'] as const).map((g) => ({ value: g, label: t.nutrition.goals[g] }))} />
        </Card>
      </MView>

      <SectionTitle title={t.profile.hydration} />
      <MView entering={enter(3)}>
        <Card>
          <View className={`${row} items-center gap-3`}>
            <IconBubble icon="water" bg="#DBEAFE" color="#1D4ED8" />
            <View className="flex-1">
              <Txt weight="black" className="text-xl text-sand-900">{formatLiters(water)}</Txt>
              <Txt className="text-xs text-sand-500">{settings.waterOverrideMl ? `${t.profile.waterAuto}: ${formatLiters(autoWater)}` : t.profile.waterHint}</Txt>
            </View>
            <Stepper canMinus={water > 1000}
              onMinus={() => setSettings({ waterOverrideMl: water - 250 })}
              onPlus={() => setSettings({ waterOverrideMl: water + 250 })} />
          </View>
          {settings.waterOverrideMl !== null && (
            <MView entering={FadeIn}>
              <PressScale onPress={() => setSettings({ waterOverrideMl: null })} feedback="select" className={`${row} mt-3 items-center gap-1 self-start`}>
                <Icon name="restore" size={16} color={c[700]} />
                <Txt weight="semibold" className="text-xs text-brand-700">{t.profile.waterAuto}</Txt>
              </PressScale>
            </MView>
          )}
        </Card>
      </MView>

      <SectionTitle title={t.profile.routines} action={`+ ${t.common.add}`} onAction={() => router.push('/routine')} />
      <MView entering={enter(4)}>
        <Card className="py-1">
          {routines.map((r, i) => {
            const meta = KIND_META[r.kind];
            const days = r.days.length === 7 ? t.routine.everyDay : [...r.days].sort().map((d) => t.days[d]).join(' · ');
            return (
              <PressScale key={r.id} onPress={() => router.push({ pathname: '/routine', params: { id: r.id } })} feedback="select" scaleTo={0.98}
                className={`${row} items-center gap-3 py-3 ${i < routines.length - 1 ? 'border-b border-sand-100' : ''}`}>
                <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={38} />
                <View className="flex-1">
                  <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{r.title ?? t.routineKinds[r.kind]}</Txt>
                  <Txt numberOfLines={1} className="text-xs text-sand-500">{r.time} · {days}</Txt>
                </View>
                <Icon name="chevron-right" size={20} color="#A8A397" flip />
              </PressScale>
            );
          })}
        </Card>
      </MView>

      <SectionTitle title={t.profile.data} />
      <MView entering={enter(5)}>
        <Card className="py-1">
          <Row label={t.profile.source}><SourceBadge /></Row>
          {API_URL && <Txt numberOfLines={1} className="pb-2 text-xs text-sand-400">{API_URL}</Txt>}
          <Row label={t.report.yours} last><Txt weight="bold" className="text-sand-900">{t.profile.reports(reports.length)}</Txt></Row>
        </Card>
      </MView>
      <Button className="mt-4" variant="danger" icon="restart" label={confirmReset ? t.common.tapAgain : t.profile.reset}
        onPress={() => {
          if (!confirmReset) { setConfirmReset(true); setTimeout(() => setConfirmReset(false), 2500); return; }
          resetAll(); haptic('medium'); router.replace('/onboarding');
        }} />
      <Txt align="center" className="mt-4 text-xs text-sand-400">DZ-Routine · {t.profile.version} {Constants.expoConfig?.version ?? '1.0.0'}</Txt>
    </Screen>
  );
}
