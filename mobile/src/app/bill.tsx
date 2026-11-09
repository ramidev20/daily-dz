import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeIn, ZoomIn } from 'react-native-reanimated';
import { BILL_KINDS, BILL_META, EVERY_OPTIONS } from '../data/bills';
import type { BillEvery, BillKind } from '../data/types';
import { useT } from '../i18n';
import { addDays, addMonths, dayKey, parseDay } from '../lib/date';
import { CURRENCY } from '../lib/format';
import { useApp, useToast } from '../store/app';
import { Button, Chip, Field, IconBubble, Stepper } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

export default function BillEditor() {
  const params = useLocalSearchParams<{ id?: string; kind?: BillKind }>();
  const { t, row, locale } = useT();
  const existing = useApp((s) => s.bills.find((b) => b.id === params.id));
  const saveBill = useApp((s) => s.saveBill);
  const deleteBill = useApp((s) => s.deleteBill);
  const toast = useToast((s) => s.show);

  const initialKind: BillKind = existing?.kind ?? (params.kind && BILL_META[params.kind] ? params.kind : 'electricity');
  const [kind, setKind] = useState<BillKind>(initialKind);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [provider, setProvider] = useState(existing?.provider ?? BILL_META[initialKind].providers[0] ?? '');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [due, setDue] = useState(existing?.due ?? addDays(dayKey(), 7));
  const [every, setEvery] = useState<BillEvery>(existing?.every ?? BILL_META[initialKind].every);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pickKind = (k: BillKind) => {
    setKind(k);
    if (!existing) {
      setEvery(BILL_META[k].every);
      setProvider(BILL_META[k].providers[0] ?? '');
    }
  };
  const value = Number(amount.replace(/[^\d.]/g, '')) || 0;
  const d = parseDay(due);
  const dueLabel = `${t.daysLong[d.getDay()]} ${d.getDate()} ${t.months[d.getMonth()]} ${d.getFullYear()}`;

  const save = () => {
    saveBill({ id: existing?.id, kind, label: label.trim() || undefined, provider: provider.trim() || undefined, amount: value, due, every, archived: false });
    haptic('success');
    toast(`${t.common.save} ✓`);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={existing ? t.bills.edit : t.bills.add} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Column>
          <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.bills.kind}</Txt>
          <View className={`${row} flex-wrap gap-2.5`}>
            {BILL_KINDS.map((k, i) => {
              const meta = BILL_META[k];
              const active = k === kind;
              return (
                <MView key={k} entering={ZoomIn.delay(i * 30).springify()} style={{ width: '23%' }}>
                  <PressScale onPress={() => pickKind(k)} feedback="select" scaleTo={0.92}
                    className={`items-center gap-1.5 rounded-2xl border-2 bg-white py-3 ${active ? 'border-brand-600' : 'border-transparent'}`}>
                    <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={40} />
                    <Txt weight={active ? 'bold' : 'medium'} align="center" numberOfLines={1} className="px-1 text-[11px] text-sand-700">{t.bills.kinds[k]}</Txt>
                  </PressScale>
                </MView>
              );
            })}
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.bills.provider}</Txt>
          {BILL_META[kind].providers.length > 0 && (
            <MView key={kind} entering={FadeIn} className={`${row} mb-2 flex-wrap gap-2`}>
              {BILL_META[kind].providers.map((p) => <Chip key={p} label={p} active={provider === p} onPress={() => setProvider(p)} />)}
            </MView>
          )}
          <Field value={provider} onChangeText={setProvider} placeholder={t.bills.providerPh} icon="domain" />

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.bills.amount} ({CURRENCY[locale]})</Txt>
          <Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" icon="cash" />

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.bills.due}</Txt>
          <View className="items-center gap-3 rounded-3xl bg-white p-4" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.06)' }}>
            <MView key={due} entering={FadeIn.duration(160)}>
              <Txt weight="black" align="center" className="text-xl text-sand-900">{dueLabel}</Txt>
            </MView>
            <View className="flex-row gap-6">
              <Stepper canMinus onMinus={() => setDue(addDays(due, -1))} onPlus={() => setDue(addDays(due, 1))}
                label={<Txt className="text-xs text-sand-400">±1 j</Txt>} />
              <Stepper canMinus onMinus={() => setDue(addMonths(due, -1))} onPlus={() => setDue(addMonths(due, 1))}
                label={<Txt className="text-xs text-sand-400">±1 m</Txt>} />
            </View>
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.bills.frequency}</Txt>
          <View className={`${row} flex-wrap gap-2`}>
            {EVERY_OPTIONS.map((e) => <Chip key={e} label={t.bills.every[e]!} active={every === e} onPress={() => setEvery(e)} />)}
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.bills.label}</Txt>
          <Field value={label} onChangeText={setLabel} placeholder={t.bills.kinds[kind]} icon="pencil-outline" />

          <Button className="mt-8" label={t.common.save} icon="check" onPress={save} disabled={value <= 0} />
          {existing && (
            <Button className="mt-3" variant="danger" icon="trash-can-outline" label={confirmDelete ? t.common.tapAgain : t.common.delete}
              onPress={() => {
                if (!confirmDelete) { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2500); return; }
                deleteBill(existing.id); haptic('medium'); router.back();
              }} />
          )}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
