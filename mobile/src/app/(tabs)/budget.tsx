import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeOutLeft, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useT } from '../../i18n';
import { CAT_META, EXPENSE_CATS, monthKey, monthlyTotals, monthStatus, spentByCat, sum, type BudgetCat } from '../../lib/budget';
import { addDays, dayKey, parseDay } from '../../lib/date';
import { useMoney } from '../../lib/money';
import { useApp } from '../../store/app';
import { useTheme } from '../../theme';
import { BarChart } from '../../ui/Charts';
import { Badge, Button, Card, Chip, Icon, IconBubble, ProgressBar, SectionTitle, SHADOW } from '../../ui/kit';
import { enter, MView, PressScale } from '../../ui/motion';
import { ProfileButton } from '../../ui/ProfileButton';
import { Ring } from '../../ui/Ring';
import { Screen } from '../../ui/Screen';
import { Txt } from '../../ui/Txt';

export default function BudgetScreen() {
  const { t, row, rtl } = useT();
  const c = useTheme();
  const money = useMoney();
  const settings = useApp((s) => s.settings);
  const expenses = useApp((s) => s.expenses);
  const payments = useApp((s) => s.payments);
  const catLimits = useApp((s) => s.catLimits);

  const now = new Date();
  const month = monthKey(now);
  const byCat = useMemo(() => spentByCat(expenses, payments, month), [expenses, payments, month]);
  const spent = sum(byCat);
  const limit = settings.monthlyBudget;
  const st = monthStatus(spent, limit, now);
  const alert = st.ratio !== null && st.ratio >= settings.alertAt;
  const months = useMemo(() => monthlyTotals(expenses, payments, 6, now), [expenses, payments, month]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = (Object.keys(CAT_META) as BudgetCat[])
    .filter((k) => (byCat[k] ?? 0) > 0 || catLimits[k])
    .sort((a, b) => (byCat[b] ?? 0) - (byCat[a] ?? 0));
  const recent = expenses.filter((e) => e.date.startsWith(month)).slice(0, 20);

  const today = dayKey(now);
  const dayLabel = (d: string) => (d === today ? t.common.today : d === addDays(today, -1) ? t.common.yesterday : t.meta.date(parseDay(d)));
  const heroColors: [string, string, string] = st.ratio !== null && st.ratio > 1
    ? ['#4C0519', '#9F1239', '#E11D48'] : [c[950], c[800], c[600]];

  return (
    <Screen
      title={t.budget.title}
      subtitle={`${t.budget.thisMonth} · ${t.monthsShort[now.getMonth()]} ${now.getFullYear()}`}
      right={
        <View className={`${row} items-center gap-2`}>
          <PressScale onPress={() => router.push('/budget-settings')} accessibilityLabel={t.budget.settings} scaleTo={0.88}
            className="h-11 w-11 items-center justify-center rounded-full bg-white" style={SHADOW}>
            <Icon name="tune-variant" size={22} color={c[800]} />
          </PressScale>
          <ProfileButton />
        </View>
      }
      fab={{ icon: 'plus', label: t.budget.addExpense, onPress: () => router.push('/expense') }}
    >
      {/* Hero */}
      <MView entering={enter(0)}>
        <LinearGradient colors={heroColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 20, ...SHADOW }}>
          {limit ? (
            <>
              <View className={`${row} items-center gap-5`}>
                <Ring size={112} stroke={11} progress={st.ratio ?? 0} color={alert ? '#FCD34D' : c[300]} track="rgba(255,255,255,0.15)">
                  <Txt weight="black" align="center" className="text-2xl text-white">{Math.round((st.ratio ?? 0) * 100)}%</Txt>
                </Ring>
                <View className="flex-1 gap-1">
                  <Txt className="text-xs text-white/70">{t.budget.spent}</Txt>
                  <MView key={`s${Math.round(spent)}`} entering={ZoomIn.duration(220)}>
                    <Txt weight="black" className="text-[26px] leading-9 text-white">{money.fmt(spent)}</Txt>
                  </MView>
                  <Txt className="text-xs text-white/70">{t.budget.ofLimit(money.fmt(limit))}</Txt>
                  <View className="mt-1">
                    <Badge tone="white" icon={st.left! < 0 ? 'alert' : 'wallet-outline'}
                      label={`${st.left! < 0 ? t.budget.over : t.budget.left}: ${money.fmt(Math.abs(st.left!))}`} />
                  </View>
                </View>
              </View>
              <View className={`${row} mt-4 flex-wrap gap-2`}>
                <Badge tone="white" icon="calendar-clock" label={t.budget.daysLeft(st.daysLeft)} />
                <Badge tone="white" icon="speedometer" label={t.budget.perDay(money.fmt(st.perDay ?? 0))} />
              </View>
              <View className="mt-3 rounded-2xl bg-black/20 p-3">
                <Txt weight="semibold" className="text-xs text-white">{t.budget.projection(money.fmt(st.projection))}</Txt>
                {st.projectedOver && <Txt className="mt-0.5 text-xs text-amber-200">{t.budget.projectionOver}</Txt>}
                {alert && <Txt className="mt-0.5 text-xs text-amber-200">{t.budget.alert(Math.round((st.ratio ?? 0) * 100))}</Txt>}
              </View>
            </>
          ) : (
            <>
              <Txt className="text-xs text-white/70">{t.budget.spent}</Txt>
              <Txt weight="black" className="text-[30px] leading-[42px] text-white">{money.fmt(spent)}</Txt>
              <Txt className="mt-1 text-sm text-white/80">{t.budget.noLimit}</Txt>
              <Button className="mt-4" variant="light" icon="target" label={t.budget.setLimit} onPress={() => router.push('/budget-settings')} />
            </>
          )}
        </LinearGradient>
      </MView>

      {/* Quick add */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mt-4"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
        {EXPENSE_CATS.map((k) => (
          <Chip key={k} label={t.budget.cats[k]} icon={CAT_META[k].icon} active={false}
            onPress={() => router.push({ pathname: '/expense', params: { cat: k } })} />
        ))}
      </ScrollView>

      {/* Categories */}
      {cats.length > 0 && (
        <>
          <SectionTitle title={t.budget.byCategory} />
          <MView entering={enter(1)}>
            <Card className="gap-4">
              {cats.map((k, i) => {
                const v = byCat[k] ?? 0;
                const lim = catLimits[k];
                const ratio = lim ? v / lim : spent ? v / spent : 0;
                const color = lim && ratio > 1 ? '#E11D48' : lim && ratio >= settings.alertAt ? '#F59E0B' : CAT_META[k].color;
                return (
                  <PressScale key={k} onPress={() => (k === 'bills' ? router.push('/bills') : router.push({ pathname: '/expense', params: { cat: k } }))}
                    feedback={false} scaleTo={0.98} className="gap-1.5">
                    <View className={`${row} items-center gap-3`}>
                      <IconBubble icon={CAT_META[k].icon} bg={CAT_META[k].bg} color={CAT_META[k].color} size={36} />
                      <Txt weight="semibold" className="flex-1 text-sm text-sand-800">{t.budget.cats[k]}</Txt>
                      <View className={rtl ? 'items-start' : 'items-end'}>
                        <Txt weight="black" className="text-sm text-sand-900">{money.fmt(v)}</Txt>
                        {lim ? <Txt className="text-[11px] text-sand-500">{t.budget.ofLimit(money.fmt(lim))}</Txt> : null}
                      </View>
                    </View>
                    <ProgressBar value={Math.min(1, ratio)} color={color} height={6} key={`${k}-${i}`} />
                  </PressScale>
                );
              })}
            </Card>
          </MView>
        </>
      )}

      {/* History */}
      <SectionTitle title={t.budget.last6} />
      <MView entering={enter(2)}>
        <Card>
          <BarChart values={months.map((m) => money.fromBase(m.total))} labels={months.map((m) => t.monthsShort[m.month]!)}
            color={c[600]} highlight={months.length - 1} renderValue={(v) => money.fmtDisplay(v, { compact: true })} />
          {limit ? (
            <View className={`${row} mt-3 items-center gap-1.5`}>
              <View className="h-0.5 w-4 rounded bg-rose-500" />
              <Txt className="text-[11px] text-sand-500">{t.budget.limit}: {money.fmt(limit)}</Txt>
            </View>
          ) : null}
        </Card>
      </MView>

      {/* Recent */}
      <SectionTitle title={t.budget.recent} />
      <Card className="py-1">
        {recent.length === 0 && <Txt align="center" className="py-6 text-sm text-sand-400">{t.budget.noExpenses}</Txt>}
        {recent.map((e, i) => {
          const meta = CAT_META[e.cat];
          return (
            <MView key={e.id} exiting={FadeOutLeft.duration(180)} layout={LinearTransition.springify()}>
              <PressScale onPress={() => router.push({ pathname: '/expense', params: { id: e.id } })} feedback="select" scaleTo={0.98}
                className={`${row} items-center gap-3 py-3 ${i < recent.length - 1 ? 'border-b border-sand-100' : ''}`}>
                <IconBubble icon={e.source === 'basket' ? 'basket-check-outline' : meta.icon} bg={meta.bg} color={meta.color} size={38} />
                <View className="flex-1">
                  <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{e.note || t.budget.cats[e.cat]}</Txt>
                  <Txt className="text-xs text-sand-500">{t.budget.cats[e.cat]} · {dayLabel(e.date)}</Txt>
                </View>
                <Txt weight="black" className="text-[15px] text-sand-900">{money.fmt(e.amount)}</Txt>
              </PressScale>
            </MView>
          );
        })}
      </Card>
    </Screen>
  );
}
