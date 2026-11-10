import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { API_URL } from '../data/prices';
import { KIND_META } from '../data/routines';
import type { IconName } from '../data/types';
import { LANGUAGES, useT } from '../i18n';
import { activeBills } from '../lib/bills';
import { waterTarget } from '../lib/calc';
import { formatLiters } from '../lib/format';
import { useMoney } from '../lib/money';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Button, Card, Icon, IconBubble, SectionTitle, SHADOW, Stepper } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { SourceBadge } from '../ui/SourceBadge';
import { ThemePicker } from '../ui/ThemePicker';
import { Txt, useFont } from '../ui/Txt';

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

/** Tappable settings row: icon, label, current value, chevron. */
function LinkRow({ icon, label, value, href, last }: { icon: IconName; label: string; value: ReactNode; href: Href; last?: boolean }) {
  const { row } = useT();
  const c = useTheme();
  return (
    <PressScale onPress={() => router.push(href)} feedback="select" scaleTo={0.98}
      className={`${row} items-center gap-3 py-3 ${last ? '' : 'border-b border-sand-100'}`}>
      <IconBubble icon={icon} bg={c[50]} color={c[700]} size={38} />
      <Txt weight="bold" className="flex-1 text-[15px] text-sand-900">{label}</Txt>
      {typeof value === 'string' ? <Txt weight="semibold" numberOfLines={1} className="max-w-[45%] text-sm text-sand-500">{value}</Txt> : value}
      <Icon name="chevron-right" size={20} color="#A8A397" flip />
    </PressScale>
  );
}

export default function ProfileScreen() {
  const { t, row, rtl, locale } = useT();
  const font = useFont();
  const money = useMoney();
  const profile = useApp((s) => s.profile);
  const settings = useApp((s) => s.settings);
  const routines = useApp((s) => s.routines);
  const reports = useApp((s) => s.reports);
  const bills = useApp((s) => s.bills);
  const myPrices = useApp((s) => s.myPrices);
  const setProfile = useApp((s) => s.setProfile);
  const setSettings = useApp((s) => s.setSettings);
  const resetAll = useApp((s) => s.resetAll);
  const c = useTheme();
  const [confirmReset, setConfirmReset] = useState(false);
  const autoWater = waterTarget(profile, settings.hotClimate);
  const water = settings.waterOverrideMl ?? autoWater;
  const lang = LANGUAGES.find((l) => l.id === locale);

  return (
    <Screen title={t.profile.title} back>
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
                style={{ color: '#FFFFFF', fontSize: 22, ...font('black'), paddingVertical: 2, textAlign: rtl ? 'right' : 'left' }}
              />
              <View className={`${row} mt-1 gap-2`}>
                <View className="rounded-full bg-white/15 px-2.5 py-1"><Txt className="text-xs text-white">{lang?.flag} {lang?.name}</Txt></View>
                <View className="rounded-full bg-white/15 px-2.5 py-1"><Txt className="text-xs text-white">{money.currency.flag} {money.currency.code}</Txt></View>
              </View>
            </View>
          </View>
        </LinearGradient>
      </MView>

      <SectionTitle title={t.profile.appearance} />
      <MView entering={enter(1)}><Card><ThemePicker /></Card></MView>

      <SectionTitle title={t.profile.preferences} />
      <MView entering={enter(1)}>
        <Card className="py-1">
          <LinkRow icon="translate" label={t.profile.language} href="/language"
            value={<Txt weight="semibold" className="text-sm text-sand-500" style={{ fontFamily: undefined }}>{lang?.flag} {lang?.name}</Txt>} />
          <LinkRow icon="cash-multiple" label={t.profile.currency} href="/currency" value={`${money.currency.flag} ${money.currency.code} · ${money.symbol}`} />
          <LinkRow icon="wallet-outline" label={t.budget.settings} href="/budget-settings"
            value={settings.monthlyBudget ? money.fmt(settings.monthlyBudget) : t.budget.noCatLimit} />
          <LinkRow icon="receipt" label={t.bills.title} href="/bills" value={String(activeBills(bills).length)} />
          <LinkRow icon="pencil-outline" label={t.adjust.title} href="/market" value={t.profile.myPrices(Object.keys(myPrices).length)} last />
        </Card>
      </MView>
      <MView entering={enter(2)} className="mt-3">
        <Card className="gap-2">
          <Txt weight="semibold" className="text-[15px] text-sand-700">{t.profile.market}</Txt>
          <Segmented value={settings.market} onChange={(m) => setSettings({ market: m })}
            options={[{ value: 'souk', label: t.markets.souk, icon: 'storefront-outline' }, { value: 'supermarket', label: t.markets.supermarket, icon: 'cart-outline' }]} />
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
                label={<Value>{profile.age} {t.units.years}</Value>} />
            </Row>
            <Row label={t.profile.height}>
              <Stepper canMinus={profile.heightCm > 120} onMinus={() => setProfile({ heightCm: profile.heightCm - 1 })} onPlus={() => setProfile({ heightCm: Math.min(230, profile.heightCm + 1) })}
                label={<Value>{profile.heightCm} cm</Value>} />
            </Row>
            <Row label={t.profile.weight} last>
              <Stepper canMinus={profile.weightKg > 35} onMinus={() => setProfile({ weightKg: Math.round((profile.weightKg - 0.5) * 10) / 10 })}
                onPlus={() => setProfile({ weightKg: Math.min(250, Math.round((profile.weightKg + 0.5) * 10) / 10) })}
                label={<Value>{String(profile.weightKg).replace('.', t.meta.decimal)} {t.units.kg}</Value>} />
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
              <Txt weight="black" className="text-xl text-sand-900">{formatLiters(water, t)}</Txt>
              <Txt className="text-xs text-sand-500">{settings.waterOverrideMl ? `${t.profile.waterAuto}: ${formatLiters(autoWater, t)}` : t.profile.waterHint}</Txt>
            </View>
            <Stepper canMinus={water > 1000}
              onMinus={() => setSettings({ waterOverrideMl: water - 250 })}
              onPlus={() => setSettings({ waterOverrideMl: water + 250 })} />
          </View>
          <View className={`${row} mt-3 items-center justify-between border-t border-sand-100 pt-3`}>
            <View className={`${row} items-center gap-2`}>
              <Icon name="weather-sunny" size={18} color="#F59E0B" />
              <Txt weight="semibold" className="text-sm text-sand-700">{t.profile.hotClimate}</Txt>
            </View>
            <Switch value={settings.hotClimate} onValueChange={(v) => { setSettings({ hotClimate: v }); haptic('select'); }}
              trackColor={{ true: c[600], false: '#D6D3C8' }} thumbColor="#FFFFFF" />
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
