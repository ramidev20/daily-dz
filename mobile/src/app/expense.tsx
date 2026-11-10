import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeIn, ZoomIn } from 'react-native-reanimated';
import type { ExpenseCat } from '../data/types';
import { useT } from '../i18n';
import { CAT_META, EXPENSE_CATS } from '../lib/budget';
import { addDays, dayKey, parseDay } from '../lib/date';
import { parseAmount, useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { Button, Chip, Field, IconBubble, Stepper } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

export default function ExpenseEditor() {
  const params = useLocalSearchParams<{ id?: string; cat?: ExpenseCat }>();
  const { t, row } = useT();
  const money = useMoney();
  const existing = useApp((s) => s.expenses.find((e) => e.id === params.id));
  const saveExpense = useApp((s) => s.saveExpense);
  const deleteExpense = useApp((s) => s.deleteExpense);
  const toast = useToast((s) => s.show);
  const today = dayKey();

  const [cat, setCat] = useState<ExpenseCat>(existing?.cat ?? (params.cat && CAT_META[params.cat] ? params.cat : 'groceries'));
  const [amount, setAmount] = useState(money.toInput(existing?.amount));
  const [date, setDate] = useState(existing?.date ?? today);
  const [note, setNote] = useState(existing?.note ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const value = parseAmount(amount);

  const save = () => {
    saveExpense({ id: existing?.id, cat, amount: money.toBase(value), date, note: note.trim() || undefined, source: existing?.source ?? 'manual' });
    haptic('success');
    toast(t.budget.saved);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={existing ? t.budget.expenseEdit : t.budget.expenseNew} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Column>
          {/* Amount, big and first */}
          <MView entering={FadeIn} className="items-center rounded-3xl bg-white p-5" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.06)' }}>
            <Txt weight="semibold" className="text-sm text-sand-500">{t.budget.amount}</Txt>
            <Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" autoFocus={!existing}
              suffix={money.symbol} className="mt-2 w-full border-0 bg-sand-50" style={{ fontSize: 30, textAlign: 'center' }} />
          </MView>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.budget.category}</Txt>
          <View className={`${row} flex-wrap gap-2.5`}>
            {EXPENSE_CATS.map((k, i) => {
              const meta = CAT_META[k];
              const active = k === cat;
              return (
                <MView key={k} entering={ZoomIn.delay(i * 25).springify()} style={{ width: '18.4%' }}>
                  <PressScale onPress={() => setCat(k)} feedback="select" scaleTo={0.92}
                    className={`items-center gap-1 rounded-2xl border-2 bg-white py-2.5 ${active ? 'border-brand-600' : 'border-transparent'}`}>
                    <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={36} />
                    <Txt weight={active ? 'bold' : 'medium'} align="center" numberOfLines={1} className="px-0.5 text-[10px] text-sand-700">{t.budget.cats[k]}</Txt>
                  </PressScale>
                </MView>
              );
            })}
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.budget.date}</Txt>
          <View className="gap-3 rounded-3xl bg-white p-4" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.06)' }}>
            <View className={`${row} items-center justify-between`}>
              <MView key={date} entering={FadeIn.duration(160)} className="flex-1">
                <Txt weight="black" className="text-base text-sand-900">{t.meta.date(parseDay(date), true)}</Txt>
              </MView>
              <Stepper canMinus onMinus={() => setDate(addDays(date, -1))} onPlus={() => setDate(addDays(date, 1))} />
            </View>
            <View className={`${row} gap-2`}>
              <Chip label={t.common.today} active={date === today} onPress={() => setDate(today)} />
              <Chip label={t.common.yesterday} active={date === addDays(today, -1)} onPress={() => setDate(addDays(today, -1))} />
            </View>
          </View>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.budget.note}</Txt>
          <Field value={note} onChangeText={setNote} placeholder={t.budget.notePh} icon="pencil-outline" />

          <Button className="mt-8" label={t.common.save} icon="check" onPress={save} disabled={value <= 0} />
          {existing && (
            <Button className="mt-3" variant="danger" icon="trash-can-outline" label={confirmDelete ? t.common.tapAgain : t.common.delete}
              onPress={() => {
                if (!confirmDelete) { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2500); return; }
                deleteExpense(existing.id); haptic('medium'); router.back();
              }} />
          )}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
