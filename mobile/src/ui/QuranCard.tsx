import { router } from 'expo-router';
import { View } from 'react-native';
import { useT } from '../i18n';
import { dayKey } from '../lib/date';
import { streakOf } from '../lib/quran';
import { MUSHAF_PAGES, useApp } from '../store/app';
import { Badge, Card, Icon, IconBubble, ProgressBar } from './kit';
import { PressScale } from './motion';
import { Ring } from './Ring';
import { Txt } from './Txt';

export const GOLD = '#B7791F';

/** Compact Quran summary for Today. All editing lives on the /quran page. */
export function QuranCard() {
  const { t, row } = useT();
  const quran = useApp((s) => s.quran);
  const today = quran.log[dayKey()] ?? 0;
  const streak = streakOf(quran.log, quran.goal);
  const reached = today >= quran.goal;

  return (
    <PressScale onPress={() => router.push('/quran')} scaleTo={0.98} feedback="select" accessibilityLabel={t.quran.title}>
      <Card>
        <View className={`${row} items-center gap-3`}>
          <Ring size={56} stroke={6} progress={today / quran.goal} color={GOLD} track="#FEF3C7">
            {reached
              ? <Icon name="check-bold" size={22} color={GOLD} />
              : <IconBubble icon="star-crescent" bg="transparent" color="#A16207" size={30} />}
          </Ring>
          <View className="flex-1 gap-1">
            <View className={`${row} items-center justify-between gap-2`}>
              <Txt weight="bold" className="text-[15px] text-sand-900">{t.quran.title}</Txt>
              {streak > 0 && <Badge label={t.quran.streak(streak)} tone="amber" icon="fire" />}
            </View>
            <Txt className="text-xs text-sand-600">
              {today} / {t.quran.pagesN(quran.goal)} · {t.quran.page(quran.position, MUSHAF_PAGES)}
            </Txt>
            <ProgressBar value={quran.position / MUSHAF_PAGES} color={GOLD} track="#FEF3C7" height={6} />
          </View>
          <Icon name="chevron-right" size={22} color="#A8A397" flip />
        </View>
      </Card>
    </PressScale>
  );
}
