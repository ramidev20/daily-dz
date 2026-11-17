import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, ZoomIn,
} from 'react-native-reanimated';
import { usePriceOf } from '../../data/prices';
import { KIND_META } from '../../data/routines';
import type { Routine } from '../../data/types';
import { useT } from '../../i18n';
import { totalsOf, waterTarget } from '../../lib/calc';
import { dayKey, isHotSeason, minutesOf, nowMinutes } from '../../lib/date';
import { spentByCat, sum } from '../../lib/budget';
import { formatLiters } from '../../lib/format';
import { useMoney } from '../../lib/money';
import { useApp } from '../../store/app';
import { useTheme } from '../../theme';
import { BillsSummary } from '../../ui/BillsSummary';
import { ProfileButton } from '../../ui/ProfileButton';
import { QuranCard } from '../../ui/QuranCard';
import { Badge, Card, Field, Icon, IconBubble, SectionTitle, SHADOW } from '../../ui/kit';
import { enter, haptic, MView, PressScale, SPRING } from '../../ui/motion';
import { Ring } from '../../ui/Ring';
import { Screen } from '../../ui/Screen';
import { Txt } from '../../ui/Txt';

export default function TodayScreen() {
  const { t, row } = useT();
  const profile = useApp((s) => s.profile);
  const settings = useApp((s) => s.settings);
  const routines = useApp((s) => s.routines);
  const doneMap = useApp((s) => s.done);
  const waterMap = useApp((s) => s.water);
  const basket = useApp((s) => s.basket);
  const expenses = useApp((s) => s.expenses);
  const payments = useApp((s) => s.payments);
  const priceOf = usePriceOf();
  const c = useTheme();
  const money = useMoney();

  const now = new Date();
  const today = dayKey(now);
  const done = doneMap[today] ?? [];
  const todays = useMemo(
    () => routines.filter((r) => r.days.includes(now.getDay())).sort((a, b) => minutesOf(a.time) - minutesOf(b.time)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routines, today],
  );
  const doneCount = todays.filter((r) => done.includes(r.id)).length;
  const water = waterMap[today] ?? 0;
  const wTarget = settings.waterOverrideMl ?? waterTarget(profile, settings.hotClimate, now);
  const spent = totalsOf(basket, priceOf).cost;
  // Monthly limit if set, else today's grocery budget minus the basket
  const left = settings.monthlyBudget
    ? settings.monthlyBudget - sum(spentByCat(expenses, payments))
    : settings.dailyBudget - spent;
  const next = todays.find((r) => !done.includes(r.id) && minutesOf(r.time) >= nowMinutes() - 30);

  const habitP = todays.length ? doneCount / todays.length : 0;
  const waterP = Math.min(1, water / wTarget);
  const overall = (habitP + waterP) / 2;

  const dateLabel = t.meta.date(now);
  const title = profile.name ? `${t.today.greeting(now.getHours())}, ${profile.name}` : t.today.greeting(now.getHours());

  return (
    <Screen
      title={title}
      subtitle={dateLabel}
      right={<ProfileButton size={48} />}
    >
      {/* Hero */}
      <MView entering={enter(0)}>
        <LinearGradient colors={[c[950], c[800], c[600]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 24, padding: 14, ...SHADOW }}>
          <View className={`${row} items-center gap-3.5`}>
            <Ring size={72} stroke={8} progress={overall} color={c[300]} track="rgba(255,255,255,0.15)">
              <Txt weight="black" align="center" className="text-lg text-white">{Math.round(overall * 100)}%</Txt>
            </Ring>
            <View className="flex-1 gap-1.5">
              <Txt weight="semibold" className="text-xs text-brand-100">{t.today.progress}</Txt>
              <View className={`${row} justify-between gap-2`}>
                <HeroStat icon="check-circle-outline" label={t.today.habits} value={`${doneCount}/${todays.length}`} />
                <HeroStat icon="water-outline" label={t.today.water} value={formatLiters(water, t)} />
                <HeroStat icon="wallet-outline" label={settings.monthlyBudget ? t.today.budgetLeft : t.basket.left} value={money.fmt(left)} warn={left < 0} />
              </View>
            </View>
          </View>
          {next && (
            <PressScale onPress={() => router.push({ pathname: '/routine', params: { id: next.id } })}
              className={`${row} mt-2.5 items-center gap-2 self-start rounded-full bg-white/15 px-3 py-1`}>
              <Icon name="clock-outline" size={14} color={c[100]} />
              <Txt weight="semibold" className="text-xs text-brand-50">
                {t.today.upNext} · {next.title ?? t.routineKinds[next.kind]} · {next.time}
              </Txt>
            </PressScale>
          )}
        </LinearGradient>
      </MView>

      <MView entering={enter(1)} className="mt-3">
        <WaterCard water={water} target={wTarget} />
      </MView>

      <MView entering={enter(2)} className="mt-3">
        <QuranCard />
      </MView>

      <MView entering={enter(3)} className="mt-3">
        <BillsSummary />
      </MView>

      <SectionTitle title={t.today.habitsTitle} action={`+ ${t.common.add}`} onAction={() => router.push('/routine')} />
      {todays.length === 0 && <Txt className="text-sand-500">{t.today.noHabits}</Txt>}
      {todays.length > 0 && doneCount === todays.length && (
        <MView entering={ZoomIn.springify()} className="mb-3">
          <Badge label={t.today.allDone} tone="green" icon="party-popper" />
        </MView>
      )}
      <View className="gap-2.5">
        {todays.map((r, i) => (
          <MView key={r.id} entering={enter(i + 2)} layout={LinearTransition.springify()}>
            <HabitRow routine={r} done={done.includes(r.id)} />
          </MView>
        ))}
      </View>

      <Tasks />
    </Screen>
  );
}

function HeroStat({ icon, label, value, warn }: { icon: 'check-circle-outline' | 'water-outline' | 'wallet-outline'; label: string; value: string; warn?: boolean }) {
  const { row } = useT();
  const c = useTheme();
  // Compact stat column: value on top, icon + label underneath
  return (
    <View className="shrink gap-0.5">
      <Txt weight="black" numberOfLines={1} adjustsFontSizeToFit className={`text-[15px] ${warn ? 'text-rose-300' : 'text-white'}`}>{value}</Txt>
      <View className={`${row} items-center gap-1`}>
        <Icon name={icon} size={12} color={c[200]} />
        <Txt numberOfLines={1} className="text-[11px] text-brand-100">{label}</Txt>
      </View>
    </View>
  );
}

function WaterCard({ water, target }: { water: number; target: number }) {
  const { t, row } = useT();
  const addWater = useApp((s) => s.addWater);
  const fill = useSharedValue(0);
  const p = Math.min(1, water / target);
  useEffect(() => { fill.value = withSpring(p, { damping: 14, stiffness: 90 }); }, [p, fill]);
  const fillStyle = useAnimatedStyle(() => ({ height: `${fill.value * 100}%` }));
  const reached = water >= target;

  const add = (ml: number) => {
    const before = water < target;
    addWater(ml);
    haptic(before && water + ml >= target ? 'success' : 'light');
  };

  return (
    <Card>
      <View className={`${row} items-stretch gap-4`}>
        {/* bottle */}
        <View className="h-28 w-14 justify-end overflow-hidden rounded-[20px] border-2 border-blue-100 bg-blue-50">
          <MView style={[{ backgroundColor: '#3B82F6', width: '100%' }, fillStyle]}>
            <View className="h-2 w-full bg-blue-400/70" />
          </MView>
          <View className="absolute inset-0 items-center justify-center">
            <Txt weight="black" align="center" className={`text-sm ${p > 0.5 ? 'text-white' : 'text-blue-700'}`}>{Math.round(p * 100)}%</Txt>
          </View>
        </View>

        <View className="flex-1 justify-between">
          <View>
            <View className={`${row} items-center gap-2`}>
              <Icon name="water" size={18} color="#2563EB" />
              <Txt weight="bold" className="text-base text-sand-900">{t.today.waterTitle}</Txt>
            </View>
            <Txt weight="black" className="text-[22px] leading-8 text-sand-900">{formatLiters(water, t)}</Txt>
            <Txt className="text-sm text-sand-500">{t.today.waterOf(formatLiters(water, t), formatLiters(target, t))}</Txt>
            {reached ? (
              <MView entering={ZoomIn.springify()} className="mt-1.5"><Badge label={t.today.waterDone} tone="green" icon="check" /></MView>
            ) : isHotSeason() ? (
              <View className="mt-1.5"><Badge label={t.today.hotTip} tone="amber" icon="weather-sunny" /></View>
            ) : null}
          </View>
          <View className={`${row} mt-3 gap-2`}>
            {[250, 500].map((ml) => (
              <PressScale key={ml} onPress={() => add(ml)} className={`${row} flex-1 items-center justify-center gap-1 rounded-2xl bg-blue-600 py-2.5`}>
                <Icon name="plus" size={16} color="#FFFFFF" />
                <Txt weight="bold" className="text-sm text-white">{ml} ml</Txt>
              </PressScale>
            ))}
            <PressScale onPress={() => addWater(-250)} disabled={water <= 0} accessibilityLabel="−250 ml"
              className="w-11 items-center justify-center rounded-2xl bg-blue-50">
              <Icon name="undo-variant" size={18} color="#1D4ED8" />
            </PressScale>
          </View>
        </View>
      </View>
    </Card>
  );
}

function HabitRow({ routine, done }: { routine: Routine; done: boolean }) {
  const { t, row } = useT();
  const toggle = useApp((s) => s.toggleRoutine);
  const meta = KIND_META[routine.kind];
  const c = useTheme();
  const s = useSharedValue(1);
  const check = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const onToggle = () => {
    s.value = withSequence(withSpring(1.3, SPRING), withSpring(1, SPRING));
    haptic(done ? 'light' : 'success');
    toggle(routine.id);
  };
  return (
    <View className={`${row} items-center gap-3`}>
      <Txt weight="bold" align="center" className={`w-12 text-[13px] ${done ? 'text-sand-400' : 'text-sand-600'}`}>{routine.time}</Txt>
      <PressScale onPress={() => router.push({ pathname: '/routine', params: { id: routine.id } })} scaleTo={0.98} feedback={false}
        className={`${row} flex-1 items-center gap-3 rounded-3xl bg-white p-3`} style={[SHADOW, done && { opacity: 0.65 }]}>
        <IconBubble icon={meta.icon} bg={done ? c[50] : meta.bg} color={done ? c[600] : meta.color} size={42} />
        <View className="flex-1">
          <Txt weight="bold" numberOfLines={1} className={`text-[15px] ${done ? 'text-sand-400 line-through' : 'text-sand-900'}`}>
            {routine.title ?? t.routineKinds[routine.kind]}
          </Txt>
          <Txt numberOfLines={1} className="text-xs text-sand-500">{t.routineKinds[routine.kind]}</Txt>
        </View>
        <PressScale onPress={onToggle} hitSlop={10} feedback={false} accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
          <MView style={check} className={`h-8 w-8 items-center justify-center rounded-full border-2 ${done ? 'border-brand-600 bg-brand-600' : 'border-sand-300 bg-white'}`}>
            {done && <MView entering={ZoomIn.springify()}><Icon name="check-bold" size={16} color="#FFFFFF" /></MView>}
          </MView>
        </PressScale>
      </PressScale>
    </View>
  );
}

function Tasks() {
  const { t, row } = useT();
  const tasks = useApp((s) => s.tasks);
  const addTask = useApp((s) => s.addTask);
  const toggleTask = useApp((s) => s.toggleTask);
  const deleteTask = useApp((s) => s.deleteTask);
  const c = useTheme();
  const [text, setText] = useState('');
  const submit = () => { if (text.trim()) { addTask(text); setText(''); haptic('light'); } };
  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done));

  return (
    <>
      <SectionTitle title={t.today.tasksTitle} />
      <Card className="gap-1">
        <View className={`${row} items-center gap-2`}>
          <Field className="flex-1" value={text} onChangeText={setText} placeholder={t.today.taskPlaceholder}
            onSubmitEditing={submit} returnKeyType="done" icon="checkbox-marked-circle-plus-outline" />
          <PressScale onPress={submit} disabled={!text.trim()} className="h-12 w-12 items-center justify-center rounded-2xl bg-brand-800">
            <Icon name="plus" size={22} color="#FFFFFF" />
          </PressScale>
        </View>
        {sorted.length === 0 && <Txt align="center" className="py-4 text-sm text-sand-400">{t.today.noTasks}</Txt>}
        {sorted.map((task) => (
          <MView key={task.id} entering={FadeIn.duration(250)} exiting={FadeOut.duration(180)} layout={LinearTransition.springify()}
            className={`${row} items-center gap-3 border-b border-sand-100 py-2.5`}>
            <PressScale onPress={() => toggleTask(task.id)} hitSlop={8} feedback="select" accessibilityRole="checkbox" accessibilityState={{ checked: task.done }}>
              <Icon name={task.done ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={24} color={task.done ? c[600] : '#A8A397'} />
            </PressScale>
            <Txt className={`flex-1 text-[15px] ${task.done ? 'text-sand-400 line-through' : 'text-sand-800'}`}>{task.title}</Txt>
            <PressScale onPress={() => deleteTask(task.id)} hitSlop={8} accessibilityLabel={t.common.delete}>
              <Icon name="close" size={18} color="#A8A397" />
            </PressScale>
          </MView>
        ))}
      </Card>
    </>
  );
}
