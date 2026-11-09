import { View } from 'react-native';
import { ZoomIn } from 'react-native-reanimated';
import { useT } from '../i18n';
import { addDays, dayKey } from '../lib/date';
import { MUSHAF_PAGES, useApp } from '../store/app';
import { Badge, Card, Icon, IconBubble, ProgressBar } from './kit';
import { haptic, MView, PressScale } from './motion';
import { Ring } from './Ring';
import { Txt } from './Txt';

const GOLD = '#B7791F';

/** Consecutive days (ending today, or yesterday if today isn't done yet) that met the goal. */
function streakOf(log: Record<string, number>, goal: number) {
  let d = dayKey();
  if ((log[d] ?? 0) < goal) d = addDays(d, -1);
  let n = 0;
  while ((log[d] ?? 0) >= goal) { n++; d = addDays(d, -1); }
  return n;
}

export function QuranCard() {
  const { t, row } = useT();
  const quran = useApp((s) => s.quran);
  const addPages = useApp((s) => s.addQuranPages);
  const setQuran = useApp((s) => s.setQuran);
  const today = quran.log[dayKey()] ?? 0;
  const reached = today >= quran.goal;
  const streak = streakOf(quran.log, quran.goal);

  const add = (n: number) => {
    const willReach = !reached && today + n >= quran.goal;
    addPages(n);
    haptic(willReach ? 'success' : 'light');
  };

  return (
    <Card>
      <View className={`${row} items-center justify-between gap-2`}>
        <View className={`${row} items-center gap-2.5`}>
          <IconBubble icon="star-crescent" bg="#FEF3C7" color="#A16207" size={38} />
          <Txt weight="bold" className="text-base text-sand-900">{t.quran.title}</Txt>
        </View>
        {streak > 0 && <Badge label={t.quran.streak(streak)} tone="amber" icon="fire" />}
      </View>

      <View className={`${row} mt-4 items-center gap-4`}>
        <Ring size={92} stroke={9} progress={today / quran.goal} color={GOLD} track="#FEF3C7">
          <Txt weight="black" align="center" className="text-xl leading-7 text-sand-900">{today}</Txt>
          <Txt align="center" className="text-[11px] text-sand-500">/ {quran.goal} {t.quran.pages}</Txt>
        </Ring>
        <View className="flex-1 gap-1.5">
          <Txt weight="semibold" className="text-sm text-sand-700">{t.quran.page(quran.position, MUSHAF_PAGES)}</Txt>
          <ProgressBar value={quran.position / MUSHAF_PAGES} color={GOLD} track="#FEF3C7" />
          {quran.khatmas > 0 && <Txt className="text-xs text-sand-500">{t.quran.khatmas(quran.khatmas)}</Txt>}
          {/* goal stepper */}
          <View className={`${row} mt-1 items-center gap-2`}>
            <PressScale onPress={() => setQuran({ goal: Math.max(1, quran.goal - 1) })} disabled={quran.goal <= 1} scaleTo={0.85}
              accessibilityLabel="−" className="h-7 w-7 items-center justify-center rounded-full bg-sand-100">
              <Icon name="minus" size={14} color="#3F3C35" />
            </PressScale>
            <Txt weight="semibold" className="text-xs text-sand-600">{t.quran.goal(quran.goal)}</Txt>
            <PressScale onPress={() => setQuran({ goal: Math.min(60, quran.goal + 1) })} scaleTo={0.85}
              accessibilityLabel="+" className="h-7 w-7 items-center justify-center rounded-full bg-sand-100">
              <Icon name="plus" size={14} color="#3F3C35" />
            </PressScale>
          </View>
        </View>
      </View>

      {reached && (
        <MView entering={ZoomIn.springify()} className="mt-3">
          <Badge label={t.quran.done} tone="green" icon="check" />
        </MView>
      )}

      <View className={`${row} mt-4 gap-2`}>
        {[1, 5].map((n) => (
          <PressScale key={n} onPress={() => add(n)} className={`${row} flex-1 items-center justify-center gap-1 rounded-2xl py-2.5`}
            style={{ backgroundColor: GOLD }}>
            <Icon name="plus" size={16} color="#FFFFFF" />
            <Txt weight="bold" className="text-sm text-white">{n} {t.quran.pages}</Txt>
          </PressScale>
        ))}
        <PressScale onPress={() => add(20)} className="flex-1 items-center justify-center rounded-2xl bg-amber-50 py-2.5">
          <Txt weight="bold" className="text-sm text-amber-800">{t.quran.juz}</Txt>
        </PressScale>
        <PressScale onPress={() => addPages(-1)} disabled={today <= 0} accessibilityLabel="−1"
          className="w-11 items-center justify-center rounded-2xl bg-amber-50">
          <Icon name="undo-variant" size={18} color="#92400E" />
        </PressScale>
      </View>
    </Card>
  );
}
