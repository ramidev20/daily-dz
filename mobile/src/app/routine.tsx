import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeIn, ZoomIn } from 'react-native-reanimated';
import { KIND_META, KINDS } from '../data/routines';
import type { RoutineKind } from '../data/types';
import { useT } from '../i18n';
import { useApp, useToast } from '../store/app';
import { Button, Chip, Field, Icon, IconBubble, Stepper } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5]; // Algerian week starts Saturday

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, row } = useT();
  const existing = useApp((s) => s.routines.find((r) => r.id === id));
  const saveRoutine = useApp((s) => s.saveRoutine);
  const deleteRoutine = useApp((s) => s.deleteRoutine);
  const toast = useToast((s) => s.show);

  const [kind, setKind] = useState<RoutineKind>(existing?.kind ?? 'gym');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [h0, m0] = (existing?.time ?? '18:00').split(':').map(Number) as [number, number];
  const [hour, setHour] = useState(h0);
  const [minute, setMinute] = useState(m0);
  const [days, setDays] = useState<number[]>(existing?.days ?? [6, 1, 3]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]));
  const save = () => {
    saveRoutine({ id: existing?.id, kind, title: title.trim() || undefined, time: `${pad(hour)}:${pad(minute)}`, days });
    haptic('success');
    toast(t.common.save + ' ✓');
    router.back();
  };

  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={existing ? t.routine.editTitle : t.routine.newTitle} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Column>
          <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.routine.kind}</Txt>
          <View className={`${row} flex-wrap gap-2.5`}>
            {KINDS.map((k, i) => {
              const meta = KIND_META[k];
              const active = k === kind;
              return (
                <MView key={k} entering={ZoomIn.delay(i * 35).springify()} style={{ width: '23%' }}>
                  <PressScale onPress={() => setKind(k)} feedback="select" scaleTo={0.92}
                    className={`items-center gap-1.5 rounded-2xl border-2 bg-white py-3 ${active ? 'border-brand-600' : 'border-transparent'}`}>
                    <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={40} />
                    <Txt weight={active ? 'bold' : 'medium'} align="center" numberOfLines={1} className="px-1 text-[11px] text-sand-700">{t.routineKinds[k]}</Txt>
                  </PressScale>
                </MView>
              );
            })}
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.routine.name}</Txt>
          <Field value={title} onChangeText={setTitle} placeholder={t.routineKinds[kind]} icon="pencil-outline" />

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.routine.time}</Txt>
          <View className="items-center rounded-3xl bg-white p-4" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.06)' }}>
            <MView key={`${hour}:${minute}`} entering={FadeIn.duration(160)}>
              <Txt weight="black" align="center" className="text-5xl leading-[64px] text-sand-900" style={{ writingDirection: 'ltr' }}>
                {pad(hour)}:{pad(minute)}
              </Txt>
            </MView>
            <View className="mt-2 flex-row gap-8">
              <Stepper canMinus onMinus={() => setHour((hour + 23) % 24)} onPlus={() => setHour((hour + 1) % 24)} label={<Icon name="clock-outline" size={18} color="#A8A397" />} />
              <Stepper canMinus onMinus={() => setMinute((minute + 45) % 60)} onPlus={() => setMinute((minute + 15) % 60)} label={<Txt className="text-xs text-sand-400">±15</Txt>} />
            </View>
          </View>

          <View className={`${row} mb-2 mt-6 items-center justify-between`}>
            <Txt weight="bold" className="text-sm text-sand-700">{t.routine.days}</Txt>
            <Chip label={t.routine.everyDay} active={days.length === 7} onPress={() => setDays(days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6])} />
          </View>
          <View className={`${row} flex-wrap gap-2`}>
            {WEEK_ORDER.map((d) => <Chip key={d} label={t.days[d]!} active={days.includes(d)} onPress={() => toggleDay(d)} />)}
          </View>

          <Button className="mt-8" label={t.common.save} icon="check" onPress={save} disabled={days.length === 0} />
          {existing && (
            <Button className="mt-3" variant="danger" icon="trash-can-outline" label={confirmDelete ? t.common.tapAgain : t.common.delete}
              onPress={() => {
                if (!confirmDelete) { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2500); return; }
                deleteRoutine(existing.id); haptic('medium'); router.back();
              }} />
          )}
        </Column>
      </ScrollView>
    </View>
  );
}
