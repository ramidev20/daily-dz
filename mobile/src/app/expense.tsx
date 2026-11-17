import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ExpenseCat } from '../data/types';
import { useT } from '../i18n';
import { CAT_META, EXPENSE_CATS } from '../lib/budget';
import { addDays, dayKey, parseDay } from '../lib/date';
import { useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { Button, Chip, Field, Icon } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'] as const;

/** New / edit expense: big amount + built-in keypad, category strip, date shortcuts, note. */
export default function ExpenseEditor() {
  const params = useLocalSearchParams<{ id?: string; cat?: ExpenseCat }>();
  const { t, row, rtl } = useT();
  const c = useTheme();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const existing = useApp((s) => s.expenses.find((e) => e.id === params.id));
  const saveExpense = useApp((s) => s.saveExpense);
  const deleteExpense = useApp((s) => s.deleteExpense);
  const toast = useToast((s) => s.show);
  const today = dayKey();
  const decimals = money.currency.decimals;

  const [cat, setCat] = useState<ExpenseCat>(existing?.cat ?? (params.cat && CAT_META[params.cat] ? params.cat : 'groceries'));
  const [amount, setAmount] = useState(money.toInput(existing?.amount));   // plain digits with '.' as decimal
  const [date, setDate] = useState(existing?.date ?? today);
  const [note, setNote] = useState(existing?.note ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const value = Number(amount) || 0;
  const meta = CAT_META[cat];

  const press = (k: (typeof KEYS)[number]) => {
    haptic('select');
    setAmount((a) => {
      if (k === '⌫') return a.slice(0, -1);
      if (k === '.') return decimals === 0 || a.includes('.') ? a : (a || '0') + '.';
      const [, frac] = a.split('.');
      if (frac !== undefined && frac.length >= decimals) return a;     // currency precision
      if (a.replace('.', '').length >= 9) return a;
      return a === '0' ? k : a + k;
    });
  };

  const save = () => {
    saveExpense({ id: existing?.id, cat, amount: money.toBase(value), date, note: note.trim() || undefined, source: existing?.source ?? 'manual' });
    haptic('success');
    toast(t.budget.saved);
    router.back();
  };
  const remove = () => {
    if (!existing) return;
    if (!confirmDelete) { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2500); return; }
    deleteExpense(existing.id); haptic('medium'); router.back();
  };

  const shown = amount ? amount.replace('.', t.meta.decimal) : '0';
  const sym = money.symbol;
  const pre = money.fmtDisplay(1).startsWith(sym);

  return (
    <View className="flex-1 bg-white">
      <ModalHeader title={existing ? t.budget.expenseEdit : t.budget.expenseNew}
        right={existing ? (
          <PressScale onPress={remove} feedback="medium" accessibilityLabel={t.common.delete}
            className={`h-10 items-center justify-center rounded-full px-3 ${confirmDelete ? 'bg-rose-600' : 'bg-rose-50'}`}>
            {confirmDelete ? <Txt weight="bold" className="text-[11px] text-white">{t.common.tapAgain}</Txt>
              : <Icon name="trash-can-outline" size={20} color="#BE123C" />}
          </PressScale>
        ) : undefined} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
        <Column>
          {/* Amount */}
          <View className="items-center rounded-3xl px-4 py-5" style={{ backgroundColor: meta.bg }}>
            <View className={`${row} items-center gap-2`}>
              <Icon name={meta.icon} size={18} color={meta.color} />
              <Txt weight="bold" className="text-sm" style={{ color: meta.color }}>{t.budget.cats[cat]}</Txt>
            </View>
            <MView key={shown} entering={ZoomIn.duration(120)} className="mt-1 flex-row items-baseline" style={{ direction: 'ltr' }}>
              {pre && <Txt weight="bold" className="mr-1 text-2xl text-sand-600">{sym}</Txt>}
              <Txt weight="black" numberOfLines={1} adjustsFontSizeToFit
                className={`text-[48px] leading-[60px] ${value ? 'text-sand-900' : 'text-sand-300'}`}>{shown}</Txt>
              {!pre && <Txt weight="bold" className="ml-2 text-2xl text-sand-600">{sym}</Txt>}
            </MView>
          </View>

          {/* Category strip */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mt-3"
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
            {EXPENSE_CATS.map((k) => (
              <Chip key={k} label={t.budget.cats[k]} icon={CAT_META[k].icon} active={k === cat} onPress={() => setCat(k)} />
            ))}
          </ScrollView>

          {/* Date */}
          <View className={`${row} mt-3 items-center gap-2`}>
            <Chip label={t.common.today} active={date === today} onPress={() => setDate(today)} />
            <Chip label={t.common.yesterday} active={date === addDays(today, -1)} onPress={() => setDate(addDays(today, -1))} />
            <View className={`${row} flex-1 items-center justify-end gap-1`}>
              <PressScale onPress={() => setDate(addDays(date, -1))} scaleTo={0.85} accessibilityLabel="−1" hitSlop={6}
                className="h-9 w-9 items-center justify-center rounded-full bg-sand-100">
                <Icon name="chevron-left" size={20} color="#3F3C35" flip />
              </PressScale>
              <MView key={date} entering={FadeIn.duration(140)}>
                <Txt weight="semibold" numberOfLines={1} className="max-w-[120px] text-xs text-sand-700">{t.meta.date(parseDay(date))}</Txt>
              </MView>
              <PressScale onPress={() => setDate(addDays(date, 1))} disabled={date >= today} scaleTo={0.85} accessibilityLabel="+1" hitSlop={6}
                className="h-9 w-9 items-center justify-center rounded-full bg-sand-100">
                <Icon name="chevron-right" size={20} color="#3F3C35" flip />
              </PressScale>
            </View>
          </View>

          <View className="mt-3">
            <Field value={note} onChangeText={setNote} placeholder={t.budget.notePh} icon="pencil-outline" />
          </View>

          {/* Keypad */}
          <View className="mt-3 flex-row flex-wrap" style={{ marginHorizontal: -4, direction: 'ltr' }}>
            {KEYS.map((k) => {
              const off = k === '.' && decimals === 0;
              return (
                <View key={k} style={{ width: '33.333%', padding: 4 }}>
                  <PressScale onPress={() => press(k)} disabled={off} feedback={false} scaleTo={0.92}
                    accessibilityLabel={k === '⌫' ? 'delete' : k === '.' ? t.meta.decimal : k}
                    className="h-14 items-center justify-center rounded-2xl bg-sand-50">
                    {k === '⌫'
                      ? <Icon name="backspace-outline" size={24} color="#29271F" />
                      : <Txt weight="bold" className="text-2xl text-sand-900">{k === '.' ? t.meta.decimal : k}</Txt>}
                  </PressScale>
                </View>
              );
            })}
          </View>
        </Column>
      </ScrollView>

      <View className="border-t border-sand-100 bg-white px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 14) }}>
        <Column>
          <Button className="h-14" label={value ? `${t.common.save} · ${money.fmtDisplay(value)}` : t.common.save} icon="check"
            onPress={save} disabled={value <= 0} />
        </Column>
      </View>
    </View>
  );
}
