import { router } from 'expo-router';
import { View } from 'react-native';
import { BILL_META } from '../data/bills';
import { useT } from '../i18n';
import { activeBills, billStatus, dueThisMonth } from '../lib/bills';
import { useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { Badge, Card, Icon, IconBubble } from './kit';
import { haptic, PressScale } from './motion';
import { Txt } from './Txt';

/** Compact bills card for the Today screen. */
export function BillsSummary() {
  const { t, row } = useT();
  const c = useTheme();
  const money = useMoney();
  const bills = useApp((s) => s.bills);
  const payBill = useApp((s) => s.payBill);
  const toast = useToast((s) => s.show);
  const list = activeBills(bills);
  const statuses = list.map((b) => billStatus(b));
  const overdue = statuses.filter((s) => s.state === 'overdue').length;
  const soon = statuses.filter((s) => s.state === 'soon').length;
  const next = list[0];

  return (
    <PressScale onPress={() => router.push('/bills')} scaleTo={0.98} feedback="select">
      <Card>
        <View className={`${row} items-center justify-between gap-2`}>
          <View className={`${row} items-center gap-2.5`}>
            <IconBubble icon="receipt" bg={c[50]} color={c[700]} size={38} />
            <View>
              <Txt weight="bold" className="text-base text-sand-900">{t.today.billsTitle}</Txt>
              {list.length > 0 && <Txt className="text-xs text-sand-500">{t.bills.dueThisMonth} · {money.fmt(dueThisMonth(bills))}</Txt>}
            </View>
          </View>
          <Icon name="chevron-right" size={22} color="#A8A397" flip />
        </View>

        {list.length === 0 ? (
          <Txt className="mt-3 text-sm text-sand-500">{t.today.billsNone}</Txt>
        ) : (
          <>
            <View className={`${row} mt-3 flex-wrap gap-2`}>
              {overdue > 0 && <Badge label={t.today.billsOverdue(overdue)} tone="red" icon="alert-circle-outline" />}
              {soon > 0 && <Badge label={t.today.billsSoon(soon)} tone="amber" icon="clock-outline" />}
              {overdue === 0 && soon === 0 && <Badge label={t.today.billsOk} tone="green" icon="check" />}
            </View>
            {next && (() => {
              const meta = BILL_META[next.kind];
              const st = billStatus(next);
              return (
                <View className={`${row} mt-3 items-center gap-3 rounded-2xl bg-sand-50 p-2.5`}>
                  <IconBubble icon={meta.icon} bg={meta.bg} color={meta.color} size={36} />
                  <View className="flex-1">
                    <Txt weight="bold" numberOfLines={1} className="text-sm text-sand-900">{next.label || t.bills.kinds[next.kind]}</Txt>
                    <Txt weight="semibold" className={`text-xs ${st.state === 'overdue' ? 'text-rose-600' : st.state === 'soon' ? 'text-amber-700' : 'text-sand-500'}`}>
                      {st.days < 0 ? t.bills.lateBy(-st.days) : t.bills.dueIn(st.days)} · {money.fmt(next.amount)}
                    </Txt>
                  </View>
                  <PressScale onPress={() => { payBill(next.id); haptic('success'); toast(t.bills.paidToast); }}
                    className="rounded-full bg-brand-800 px-3.5 py-2">
                    <Txt weight="bold" className="text-xs text-white">{t.bills.pay}</Txt>
                  </PressScale>
                </View>
              );
            })()}
          </>
        )}
      </Card>
    </PressScale>
  );
}
