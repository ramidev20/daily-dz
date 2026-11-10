import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useT } from '../i18n';
import { CAT_META, EXPENSE_CATS, type BudgetCat } from '../lib/budget';
import { parseAmount, useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { Button, Card, Chip, Field, Icon, IconBubble, SectionTitle } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const ALERTS = [0.7, 0.8, 0.9, 1];
const LIMIT_CATS: BudgetCat[] = [...EXPENSE_CATS, 'bills'];

/** Monthly limit, daily grocery budget, alert threshold and per-category limits. */
export default function BudgetSettings() {
  const { t, row } = useT();
  const c = useTheme();
  const money = useMoney();
  const settings = useApp((s) => s.settings);
  const catLimits = useApp((s) => s.catLimits);
  const setSettings = useApp((s) => s.setSettings);
  const setCatLimit = useApp((s) => s.setCatLimit);
  const toast = useToast((s) => s.show);

  const [monthly, setMonthly] = useState(money.toInput(settings.monthlyBudget));
  const [daily, setDaily] = useState(money.toInput(settings.dailyBudget));
  const [alertAt, setAlertAt] = useState(settings.alertAt);
  const [limits, setLimits] = useState<Record<string, string>>(
    Object.fromEntries(LIMIT_CATS.map((k) => [k, money.toInput(catLimits[k])])),
  );

  // Currency changed from here (via /currency): refill the fields in the new currency.
  useEffect(() => {
    setMonthly(money.toInput(settings.monthlyBudget));
    setDaily(money.toInput(settings.dailyBudget));
    setLimits(Object.fromEntries(LIMIT_CATS.map((k) => [k, money.toInput(catLimits[k])])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [money.currency.code, money.basePerUnit]);

  const save = () => {
    const m = parseAmount(monthly);
    setSettings({ monthlyBudget: m > 0 ? money.toBase(m) : null, dailyBudget: money.toBase(parseAmount(daily)), alertAt });
    for (const k of LIMIT_CATS) {
      const v = parseAmount(limits[k] ?? '');
      setCatLimit(k, v > 0 ? money.toBase(v) : null);
    }
    haptic('success');
    toast(`${t.common.save} ✓`);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={t.budget.settings} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Column>
          <MView entering={enter(0)}>
            <Card className="gap-4">
              <View>
                <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.budget.monthly}</Txt>
                <Field value={monthly} onChangeText={setMonthly} keyboardType="decimal-pad" placeholder="0" icon="calendar-month-outline" suffix={money.symbol} />
              </View>
              <View>
                <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.budget.daily}</Txt>
                <Field value={daily} onChangeText={setDaily} keyboardType="decimal-pad" placeholder="0" icon="cart-outline" suffix={money.symbol} />
              </View>
              <View>
                <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.budget.alertAt}</Txt>
                <View className={`${row} gap-2`}>
                  {ALERTS.map((a) => <Chip key={a} label={`${Math.round(a * 100)}%`} active={alertAt === a} onPress={() => setAlertAt(a)} />)}
                </View>
              </View>
              <PressScale onPress={() => router.push('/currency')} feedback="select"
                className={`${row} items-center gap-3 rounded-2xl bg-sand-50 p-3`}>
                <Txt className="text-2xl">{money.currency.flag}</Txt>
                <View className="flex-1">
                  <Txt weight="bold" className="text-sm text-sand-900">{t.profile.currency}</Txt>
                  <Txt className="text-xs text-sand-500">{money.currency.code} · {money.symbol}</Txt>
                </View>
                <Icon name="chevron-right" size={20} color={c[700]} flip />
              </PressScale>
            </Card>
          </MView>

          <SectionTitle title={t.budget.catLimits} />
          <MView entering={enter(1)}>
            <Card className="gap-2.5">
              {LIMIT_CATS.map((k) => (
                <View key={k} className={`${row} items-center gap-3`}>
                  <IconBubble icon={CAT_META[k].icon} bg={CAT_META[k].bg} color={CAT_META[k].color} size={34} />
                  <Txt weight="semibold" numberOfLines={1} className="flex-1 text-sm text-sand-800">{t.budget.cats[k]}</Txt>
                  <View style={{ width: 140 }}>
                    <Field value={limits[k]} onChangeText={(v) => setLimits((s) => ({ ...s, [k]: v }))} keyboardType="decimal-pad"
                      placeholder={t.budget.noCatLimit} suffix={money.symbol} style={{ paddingVertical: 8, fontSize: 14 }} />
                  </View>
                </View>
              ))}
            </Card>
          </MView>

          <Button className="mt-6" label={t.common.save} icon="check" onPress={save} />
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
