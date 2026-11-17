import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeIn, FadeOutLeft, LinearTransition, ZoomIn } from 'react-native-reanimated';
import type { Expense } from '../../data/types';
import { useT } from '../../i18n';
import { CAT_META, EXPENSE_CATS, monthKey, monthlyTotals, monthStatus, spentByCat, sum, type BudgetCat } from '../../lib/budget';
import { addDays, dayKey, parseDay } from '../../lib/date';
import { useMoney } from '../../lib/money';
import { useApp } from '../../store/app';
import { useTheme } from '../../theme';
import { BarChart } from '../../ui/Charts';
import { Button, Card, Chip, Icon, IconBubble, ProgressBar, SectionTitle, SHADOW } from '../../ui/kit';
import { enter, haptic, MView, PressScale } from '../../ui/motion';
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
  const [offset, setOffset] = useState(0);              // 0 = this month, -1 = last month…
  const [filter, setFilter] = useState<BudgetCat | null>(null);

  const today = new Date();
  const monthDate = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const isCurrent = offset === 0;
  const month = monthKey(monthDate);
  // For past months, evaluate the status on their last day (no days left, no projection)
  const statusDate = isCurrent ? today : new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);

  const byCat = useMemo(() => spentByCat(expenses, payments, month), [expenses, payments, month]);
  const spent = sum(byCat);
  const limit = settings.monthlyBudget;
  const st = monthStatus(spent, limit, statusDate);
  const alert = st.ratio !== null && st.ratio >= settings.alertAt;
  const months = useMemo(() => monthlyTotals(expenses, payments, 6, today), [expenses, payments]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = (Object.keys(CAT_META) as BudgetCat[]).filter((k) => (byCat[k] ?? 0) > 0).sort((a, b) => (byCat[b] ?? 0) - (byCat[a] ?? 0));
  const limited = (Object.keys(catLimits) as BudgetCat[]).filter((k) => !cats.includes(k));

  // Expenses of the month (optionally one category), grouped by day
  const groups = useMemo(() => {
    const list = expenses.filter((e) => e.date.startsWith(month) && (!filter || e.cat === filter))
      .sort((a, b) => b.date.localeCompare(a.date));
    const out: { day: string; total: number; items: Expense[] }[] = [];
    for (const e of list) {
      const g = out[out.length - 1];
      if (g && g.day === e.date) { g.items.push(e); g.total += e.amount; } else out.push({ day: e.date, total: e.amount, items: [e] });
    }
    return out;
  }, [expenses, month, filter]);

  const todayKey = dayKey(today);
  const dayLabel = (d: string) => (d === todayKey ? t.common.today : d === addDays(todayKey, -1) ? t.common.yesterday : t.meta.date(parseDay(d)));
  const over = st.ratio !== null && st.ratio > 1;
  const heroColors: [string, string, string] = over ? ['#4C0519', '#9F1239', '#E11D48'] : [c[950], c[800], c[600]];

  return (
    <Screen
      title={t.budget.title}
      right={
        <View className={`${row} items-center gap-2`}>
          <PressScale onPress={() => router.push('/budget-settings')} accessibilityLabel={t.budget.settings} scaleTo={0.88}
            className="h-11 w-11 items-center justify-center rounded-full bg-white" style={SHADOW}>
            <Icon name="tune-variant" size={22} color={c[800]} />
          </PressScale>
          <ProfileButton />
        </View>
      }
      fab={isCurrent ? { icon: 'plus', label: t.budget.addExpense, onPress: () => router.push('/expense') } : undefined}
    >
      {/* Month switcher */}
      <View className={`${row} mb-3 items-center justify-between rounded-2xl bg-sand-50 p-1`}>
        <PressScale onPress={() => { setOffset(offset - 1); setFilter(null); }} feedback="select" scaleTo={0.88} accessibilityLabel="‹"
          className="h-10 w-10 items-center justify-center rounded-xl bg-white" style={SHADOW}>
          <Icon name="chevron-left" size={22} color={c[800]} flip />
        </PressScale>
        <MView key={month} entering={FadeIn.duration(180)} className="items-center">
          <Txt weight="bold" className="text-base text-sand-900">{t.monthsShort[monthDate.getMonth()]} {monthDate.getFullYear()}</Txt>
          {isCurrent && <Txt className="text-[11px] text-sand-600">{t.budget.thisMonth}</Txt>}
        </MView>
        <PressScale onPress={() => { setOffset(Math.min(0, offset + 1)); setFilter(null); }} disabled={isCurrent} feedback="select" scaleTo={0.88}
          accessibilityLabel="›" className="h-10 w-10 items-center justify-center rounded-xl bg-white" style={SHADOW}>
          <Icon name="chevron-right" size={22} color={c[800]} flip />
        </PressScale>
      </View>

      {/* Hero */}
      <MView key={`hero-${month}`} entering={enter(0)}>
        <LinearGradient colors={heroColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 16, ...SHADOW }}>
          {limit ? (
            <>
              <View className={`${row} items-center gap-4`}>
                <Ring size={92} stroke={10} progress={st.ratio ?? 0} color={alert ? '#FCD34D' : c[300]} track="rgba(255,255,255,0.15)">
                  <Txt weight="black" align="center" className="text-xl text-white">{Math.round((st.ratio ?? 0) * 100)}%</Txt>
                </Ring>
                <View className="flex-1">
                  <Txt className="text-xs text-white/75">{t.budget.spent}</Txt>
                  <MView key={`s${Math.round(spent)}`} entering={ZoomIn.duration(200)}>
                    <Txt weight="black" className="text-[26px] leading-9 text-white">{money.fmt(spent)}</Txt>
                  </MView>
                  <Txt className="text-xs text-white/75">{t.budget.ofLimit(money.fmt(limit))}</Txt>
                </View>
              </View>
              <View className="mt-3">
                <ProgressBar value={Math.min(1, st.ratio ?? 0)} color={over ? '#FECDD3' : alert ? '#FCD34D' : c[300]} track="rgba(0,0,0,0.25)" height={8} />
              </View>
              <View className={`${row} mt-3 justify-between gap-2`}>
                <View>
                  <Txt className="text-[11px] text-white/75">{st.left! < 0 ? t.budget.over : t.budget.left}</Txt>
                  <Txt weight="bold" className="text-base text-white">{money.fmt(Math.abs(st.left!))}</Txt>
                </View>
                {isCurrent && (
                  <View className={rtl ? 'items-start' : 'items-end'}>
                    <Txt className="text-[11px] text-white/75">{t.budget.daysLeft(st.daysLeft)}</Txt>
                    <Txt weight="bold" className="text-base text-white">{t.budget.perDay(money.fmt(st.perDay ?? 0))}</Txt>
                  </View>
                )}
              </View>
              {isCurrent && (st.projectedOver || alert) && (
                <View className={`${row} mt-3 items-center gap-2 rounded-2xl bg-black/20 px-3 py-2`}>
                  <Icon name="alert-outline" size={16} color="#FDE68A" />
                  <Txt className="flex-1 text-xs text-amber-100">
                    {st.projectedOver ? `${t.budget.projection(money.fmt(st.projection))} · ${t.budget.projectionOver}` : t.budget.alert(Math.round((st.ratio ?? 0) * 100))}
                  </Txt>
                </View>
              )}
            </>
          ) : (
            <>
              <Txt className="text-xs text-white/75">{t.budget.spent}</Txt>
              <Txt weight="black" className="text-[28px] leading-[40px] text-white">{money.fmt(spent)}</Txt>
              <Txt className="mt-1 text-sm text-white/85">{t.budget.noLimit}</Txt>
              <Button className="mt-3" variant="light" icon="target" label={t.budget.setLimit} onPress={() => router.push('/budget-settings')} />
            </>
          )}
        </LinearGradient>
      </MView>

      {/* Quick add */}
      {isCurrent && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mt-3"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
          {EXPENSE_CATS.map((k) => (
            <Chip key={k} label={t.budget.cats[k]} icon={CAT_META[k].icon} active={false}
              onPress={() => router.push({ pathname: '/expense', params: { cat: k } })} />
          ))}
        </ScrollView>
      )}

      {/* Categories: proportional bar + rows (tap to filter) */}
      {cats.length + limited.length > 0 && (
        <>
          <SectionTitle title={t.budget.byCategory} />
          <MView entering={enter(1)}>
            <Card className="gap-3">
              {spent > 0 && (
                <View className="h-3 flex-row overflow-hidden rounded-full bg-sand-100" style={{ direction: rtl ? 'rtl' : 'ltr' }}>
                  {cats.map((k) => <View key={k} style={{ flex: byCat[k] ?? 0, backgroundColor: CAT_META[k].color }} />)}
                </View>
              )}
              {[...cats, ...limited].map((k) => {
                const v = byCat[k] ?? 0;
                const lim = catLimits[k];
                const ratio = lim ? v / lim : 0;
                const active = filter === k;
                return (
                  <PressScale key={k} feedback="select" scaleTo={0.98}
                    onPress={() => (k === 'bills' ? router.push('/bills') : setFilter(active ? null : k))}
                    className={`gap-1.5 rounded-2xl px-2 py-1.5 ${active ? 'bg-brand-50' : ''}`}>
                    <View className={`${row} items-center gap-3`}>
                      <IconBubble icon={CAT_META[k].icon} bg={CAT_META[k].bg} color={CAT_META[k].color} size={34} />
                      <View className="flex-1">
                        <Txt weight="semibold" className="text-sm text-sand-900">{t.budget.cats[k]}</Txt>
                        <Txt className="text-[11px] text-sand-600">{spent ? `${Math.round((v / spent) * 100)}%` : '0%'}{lim ? ` · ${t.budget.ofLimit(money.fmt(lim))}` : ''}</Txt>
                      </View>
                      <Txt weight="black" className="text-sm text-sand-900">{money.fmt(v)}</Txt>
                      {k === 'bills' && <Icon name="chevron-right" size={18} color="#A8A397" flip />}
                    </View>
                    {lim ? <ProgressBar value={Math.min(1, ratio)} height={5}
                      color={ratio > 1 ? '#E11D48' : ratio >= settings.alertAt ? '#F59E0B' : CAT_META[k].color} /> : null}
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
            color={c[600]} highlight={months.findIndex((m) => m.key === month)} renderValue={(v) => money.fmtDisplay(v, { compact: true })} />
        </Card>
      </MView>

      {/* Expenses grouped by day */}
      <View className={`${row} items-end justify-between`}>
        <SectionTitle title={t.budget.recent} />
        {filter && (
          <MView entering={ZoomIn.springify()} className="mb-2">
            <Chip label={t.budget.cats[filter]} icon="close" active onPress={() => setFilter(null)} />
          </MView>
        )}
      </View>
      {groups.length === 0 ? (
        <Card><Txt align="center" className="py-6 text-sm text-sand-500">{t.budget.noExpenses}</Txt></Card>
      ) : (
        <View className="gap-3">
          {groups.map((g) => (
            <MView key={g.day} layout={LinearTransition.springify()}>
              <View className={`${row} mb-1.5 items-center justify-between px-1`}>
                <Txt weight="bold" className="text-xs uppercase tracking-wide text-sand-600">{dayLabel(g.day)}</Txt>
                <Txt weight="bold" className="text-xs text-sand-600">−{money.fmt(g.total)}</Txt>
              </View>
              <Card className="py-1">
                {g.items.map((e, i) => {
                  const meta = CAT_META[e.cat];
                  return (
                    <MView key={e.id} exiting={FadeOutLeft.duration(180)}>
                      <PressScale onPress={() => { haptic('select'); router.push({ pathname: '/expense', params: { id: e.id } }); }} feedback={false} scaleTo={0.98}
                        className={`${row} items-center gap-3 py-2.5 ${i < g.items.length - 1 ? 'border-b border-sand-100' : ''}`}>
                        <IconBubble icon={e.source === 'basket' ? 'basket-check-outline' : meta.icon} bg={meta.bg} color={meta.color} size={36} />
                        <View className="flex-1">
                          <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{e.note || t.budget.cats[e.cat]}</Txt>
                          {e.note ? <Txt className="text-xs text-sand-600">{t.budget.cats[e.cat]}</Txt> : null}
                        </View>
                        <Txt weight="black" className="text-[15px] text-sand-900">−{money.fmt(e.amount)}</Txt>
                      </PressScale>
                    </MView>
                  );
                })}
              </Card>
            </MView>
          ))}
        </View>
      )}
    </Screen>
  );
}
