import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { FadeOutLeft, LinearTransition } from 'react-native-reanimated';
import { BILL_META } from '../data/bills';
import type { Bill, BillKind } from '../data/types';
import { useT } from '../i18n';
import { activeBills, billStatus, dueThisMonth, monthlyAverage, paidByMonth, type BillState } from '../lib/bills';
import { formatDzd } from '../lib/format';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { BarChart } from '../ui/Charts';
import { Badge, Card, Chip, EmptyState, Icon, IconBubble, SectionTitle, SHADOW } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const QUICK: BillKind[] = ['electricity', 'water', 'internet', 'mobile', 'rent', 'insurance'];

export default function BillsScreen() {
  const { t, row, rtl, locale } = useT();
  const c = useTheme();
  const bills = useApp((s) => s.bills);
  const payments = useApp((s) => s.payments);
  const list = activeBills(bills);
  const months = paidByMonth(payments, 6);
  const groups: [BillState, Bill[]][] = (['overdue', 'soon', 'later'] as BillState[])
    .map((st) => [st, list.filter((b) => billStatus(b).state === st)] as [BillState, Bill[]])
    .filter(([, l]) => l.length > 0);
  const overdueCount = groups.find(([s]) => s === 'overdue')?.[1].length ?? 0;
  const groupTitle: Record<BillState, string> = { overdue: t.bills.overdue, soon: t.bills.soon, later: t.bills.later };

  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={t.bills.title} back
        right={
          <PressScale onPress={() => router.push('/bill')} accessibilityLabel={t.bills.add} scaleTo={0.88}
            className="h-10 w-10 items-center justify-center rounded-full bg-brand-800">
            <Icon name="plus" size={22} color="#FFFFFF" />
          </PressScale>
        } />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Column>
          {/* Summary */}
          <MView entering={enter(0)}>
            <LinearGradient colors={[c[950], c[800], c[600]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 28, padding: 20, ...SHADOW }}>
              <View className={`${row} justify-between`}>
                <View>
                  <Txt className="text-xs text-white/70">{t.bills.dueThisMonth}</Txt>
                  <Txt weight="black" className="text-[30px] leading-[42px] text-white">{formatDzd(dueThisMonth(bills), locale)}</Txt>
                </View>
                <View className={rtl ? 'items-start' : 'items-end'}>
                  <Txt className="text-xs text-white/70">{t.bills.monthlyAvg}</Txt>
                  <Txt weight="black" className="text-xl text-white">{formatDzd(monthlyAverage(bills), locale)}</Txt>
                  {overdueCount > 0 && <View className="mt-1"><Badge label={t.today.billsOverdue(overdueCount)} tone="red" icon="alert-circle-outline" /></View>}
                </View>
              </View>
            </LinearGradient>
          </MView>

          {/* Quick add */}
          <SectionTitle title={t.bills.quickAdd} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5"
            contentContainerStyle={{ paddingHorizontal: 20, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
            {QUICK.map((k) => (
              <Chip key={k} label={t.bills.kinds[k]} icon={BILL_META[k].icon} active={false}
                onPress={() => router.push({ pathname: '/bill', params: { kind: k } })} />
            ))}
          </ScrollView>

          {list.length === 0 && (
            <Card className="mt-5">
              <EmptyState icon="receipt-text-outline" title={t.bills.empty} sub={t.bills.emptySub} action={t.bills.add} onAction={() => router.push('/bill')} />
            </Card>
          )}

          {groups.map(([state, items]) => (
            <View key={state}>
              <SectionTitle title={`${groupTitle[state]} (${items.length})`} />
              <View className="gap-2.5">
                {items.map((b) => (
                  <MView key={b.id} entering={enter(1)} exiting={FadeOutLeft.duration(200)} layout={LinearTransition.springify()}>
                    <BillRow bill={b} />
                  </MView>
                ))}
              </View>
            </View>
          ))}

          {/* History */}
          <SectionTitle title={t.bills.history} />
          <MView entering={enter(2)}>
            <Card>
              {payments.length === 0 ? (
                <Txt align="center" className="py-6 text-sm text-sand-400">{t.bills.noHistory}</Txt>
              ) : (
                <>
                  <BarChart
                    values={months.map((m) => m.total)}
                    labels={months.map((m) => t.months[m.month]!.slice(0, 3))}
                    color={c[600]}
                    highlight={months.length - 1}
                    renderValue={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)))}
                  />
                  <View className="mt-4 gap-2">
                    {payments.slice(0, 6).map((p) => (
                      <View key={p.id} className={`${row} items-center gap-3 border-b border-sand-100 py-2`}>
                        <Icon name={BILL_META[p.kind].icon} size={18} color={BILL_META[p.kind].color} />
                        <Txt className="flex-1 text-sm text-sand-700">{t.bills.kinds[p.kind]}</Txt>
                        <Txt className="text-xs text-sand-400">{p.paidOn}</Txt>
                        <Txt weight="bold" className="text-sm text-sand-900">{formatDzd(p.amount, locale)}</Txt>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </Card>
          </MView>
        </Column>
      </ScrollView>
    </View>
  );
}

function BillRow({ bill }: { bill: Bill }) {
  const { t, row, locale } = useT();
  const payBill = useApp((s) => s.payBill);
  const toast = useToast((s) => s.show);
  const meta = BILL_META[bill.kind];
  const st = billStatus(bill);
  return (
    <PressScale onPress={() => router.push({ pathname: '/bill', params: { id: bill.id } })} scaleTo={0.98} feedback={false}
      className={`${row} items-center gap-3 rounded-3xl bg-white p-3`}
      style={[SHADOW, st.state === 'overdue' && { borderWidth: 1.5, borderColor: '#FDA4AF' }]}>
      <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={46} />
      <View className="flex-1 gap-0.5">
        <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{bill.label || t.bills.kinds[bill.kind]}</Txt>
        <Txt numberOfLines={1} className="text-xs text-sand-500">
          {[bill.provider, t.bills.every[bill.every]].filter(Boolean).join(' · ')}
        </Txt>
        <Txt weight="semibold" className={`text-xs ${st.state === 'overdue' ? 'text-rose-600' : st.state === 'soon' ? 'text-amber-700' : 'text-sand-500'}`}>
          {st.days < 0 ? t.bills.lateBy(-st.days) : t.bills.dueIn(st.days)} · {bill.due}
        </Txt>
      </View>
      <View className="items-center gap-1.5">
        <Txt weight="black" className="text-[15px] text-sand-900">{formatDzd(bill.amount, locale)}</Txt>
        <PressScale onPress={() => { payBill(bill.id); haptic('success'); toast(t.bills.paidToast); }}
          className="rounded-full bg-brand-800 px-3.5 py-1.5">
          <Txt weight="bold" className="text-xs text-white">{t.bills.pay}</Txt>
        </PressScale>
      </View>
    </PressScale>
  );
}
