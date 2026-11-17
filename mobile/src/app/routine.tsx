import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeIn, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KIND_META, KINDS } from '../data/routines';
import type { RoutineKind } from '../data/types';
import { useT } from '../i18n';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { Button, Card, Chip, Field, Icon, IconBubble } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const pad = (n: number) => String(n).padStart(2, '0');
const PRESETS = ['06:00', '07:30', '12:30', '18:00', '21:00'];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Section label used throughout the form. */
function Label({ children }: { children: string }) {
  return <Txt weight="bold" className="mb-2 mt-5 text-[13px] uppercase tracking-wide text-sand-600">{children}</Txt>;
}

/** One column of the time picker: big number with up/down arrows. */
function Spinner({ value, onUp, onDown, label }: { value: string; onUp: () => void; onDown: () => void; label: string }) {
  const c = useTheme();
  return (
    <View className="items-center">
      <PressScale onPress={onUp} feedback="select" scaleTo={0.85} accessibilityLabel={`${label} +`} hitSlop={6}
        className="h-11 w-16 items-center justify-center rounded-2xl bg-brand-50">
        <Icon name="chevron-up" size={26} color={c[700]} />
      </PressScale>
      <MView key={value} entering={FadeIn.duration(140)}>
        <Txt weight="black" align="center" className="w-20 text-[44px] leading-[60px] text-sand-900" style={{ writingDirection: 'ltr' }}>{value}</Txt>
      </MView>
      <PressScale onPress={onDown} feedback="select" scaleTo={0.85} accessibilityLabel={`${label} −`} hitSlop={6}
        className="h-11 w-16 items-center justify-center rounded-2xl bg-brand-50">
        <Icon name="chevron-down" size={26} color={c[700]} />
      </PressScale>
    </View>
  );
}

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, row, locale } = useT();
  const insets = useSafeAreaInsets();
  const existing = useApp((s) => s.routines.find((r) => r.id === id));
  const saveRoutine = useApp((s) => s.saveRoutine);
  const deleteRoutine = useApp((s) => s.deleteRoutine);
  const toast = useToast((s) => s.show);

  const [kind, setKind] = useState<RoutineKind>(existing?.kind ?? 'gym');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [h0, m0] = (existing?.time ?? '18:00').split(':').map(Number) as [number, number];
  const [hour, setHour] = useState(h0);
  const [minute, setMinute] = useState(m0);
  const [days, setDays] = useState<number[]>(existing?.days ?? [1, 3, 6]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Week starts Saturday in Arabic, Sunday in English/Japanese/Chinese, Monday elsewhere
  const weekOrder = locale === 'ar' ? [6, 0, 1, 2, 3, 4, 5] : ['en', 'ja', 'zh'].includes(locale) ? EVERY_DAY : [1, 2, 3, 4, 5, 6, 0];
  const meta = KIND_META[kind];
  const time = `${pad(hour)}:${pad(minute)}`;
  const everyDay = days.length === 7;
  const daysLabel = everyDay ? t.routine.everyDay : weekOrder.filter((d) => days.includes(d)).map((d) => t.days[d]).join(' · ');

  const toggleDay = (d: number) => { haptic('select'); setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d])); };
  const setPreset = (p: string) => { const [h, m] = p.split(':').map(Number); setHour(h!); setMinute(m!); };
  const save = () => {
    saveRoutine({ id: existing?.id, kind, title: title.trim() || undefined, time, days });
    haptic('success');
    toast(`${t.common.save} ✓`);
    router.back();
  };
  const remove = () => {
    if (!existing) return;
    if (!confirmDelete) { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2500); return; }
    deleteRoutine(existing.id); haptic('medium'); router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-white">
      <ModalHeader title={existing ? t.routine.editTitle : t.routine.newTitle} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Column>
          {/* Live preview */}
          <MView layout={LinearTransition.springify()} className={`${row} items-center gap-3 rounded-3xl p-4`} style={{ backgroundColor: meta.bg }}>
            <MView key={kind} entering={ZoomIn.springify().damping(14)}>
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/70">
                <Icon name={meta.icon} size={30} color={meta.color} />
              </View>
            </MView>
            <View className="flex-1">
              <Txt weight="black" numberOfLines={1} className="text-lg text-sand-900">{title.trim() || t.routineKinds[kind]}</Txt>
              <Txt weight="semibold" numberOfLines={1} className="text-sm" style={{ color: meta.color }}>{time} · {daysLabel || '—'}</Txt>
            </View>
          </MView>

          <Label>{t.routine.kind}</Label>
          <View className={`${row} flex-wrap`} style={{ marginHorizontal: -4 }}>
            {KINDS.map((k) => {
              const m = KIND_META[k];
              const active = k === kind;
              return (
                <View key={k} style={{ width: '25%', padding: 4 }}>
                  <PressScale onPress={() => setKind(k)} feedback="select" scaleTo={0.92} accessibilityState={{ selected: active }}
                    className={`items-center gap-1 rounded-2xl border-2 py-2.5 ${active ? 'border-brand-600 bg-brand-50' : 'border-sand-200 bg-white'}`}>
                    <IconBubble icon={m.icon} bg={m.bg} color={m.color} size={38} />
                    <Txt weight={active ? 'bold' : 'medium'} align="center" numberOfLines={1} className="px-1 text-[11px] text-sand-800">{t.routineKinds[k]}</Txt>
                  </PressScale>
                </View>
              );
            })}
          </View>

          <Label>{t.routine.name}</Label>
          <Field value={title} onChangeText={setTitle} placeholder={t.routineKinds[kind]} icon="pencil-outline" />

          <Label>{t.routine.time}</Label>
          <Card className="items-center gap-3">
            <View className="flex-row items-center gap-2" style={{ direction: 'ltr' }}>
              <Spinner value={pad(hour)} label="h" onUp={() => setHour((hour + 1) % 24)} onDown={() => setHour((hour + 23) % 24)} />
              <Txt weight="black" className="pb-1 text-[40px] text-sand-300">:</Txt>
              <Spinner value={pad(minute)} label="min" onUp={() => setMinute((minute + 5) % 60)} onDown={() => setMinute((minute + 55) % 60)} />
            </View>
            <View className={`${row} flex-wrap justify-center gap-2`}>
              {PRESETS.map((p) => <Chip key={p} label={p} active={p === time} onPress={() => setPreset(p)} />)}
            </View>
          </Card>

          <View className={`${row} items-end justify-between`}>
            <Label>{t.routine.days}</Label>
            <View className="mb-2">
              <Chip label={t.routine.everyDay} icon={everyDay ? 'check' : 'calendar-sync-outline'} active={everyDay}
                onPress={() => setDays(everyDay ? [] : EVERY_DAY)} />
            </View>
          </View>
          <View className={`${row} justify-between`}>
            {weekOrder.map((d) => {
              const on = days.includes(d);
              return (
                <PressScale key={d} onPress={() => toggleDay(d)} feedback={false} scaleTo={0.88}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.days[d]}
                  className={`h-11 w-11 items-center justify-center rounded-full ${on ? 'bg-brand-700' : 'border border-sand-200 bg-white'}`}>
                  <Txt weight="bold" align="center" numberOfLines={1} adjustsFontSizeToFit
                    className={`px-0.5 text-[12px] ${on ? 'text-white' : 'text-sand-700'}`}>{t.days[d]}</Txt>
                </PressScale>
              );
            })}
          </View>
        </Column>
      </ScrollView>

      {/* Sticky actions */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-sand-100 bg-white px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 14) }}>
        <Column>
          <View className={`${row} items-center gap-3`}>
            {existing && (
              <PressScale onPress={remove} feedback="medium" accessibilityLabel={t.common.delete}
                className={`h-14 items-center justify-center rounded-2xl px-4 ${confirmDelete ? 'bg-rose-600' : 'bg-rose-50'}`}>
                {confirmDelete
                  ? <Txt weight="bold" className="text-xs text-white">{t.common.tapAgain}</Txt>
                  : <Icon name="trash-can-outline" size={22} color="#BE123C" />}
              </PressScale>
            )}
            <Button className="h-14 flex-1" label={t.common.save} icon="check" onPress={save} disabled={days.length === 0} />
          </View>
        </Column>
      </View>
    </KeyboardAvoidingView>
  );
}
