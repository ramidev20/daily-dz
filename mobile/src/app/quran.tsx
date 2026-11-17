import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ZoomIn } from 'react-native-reanimated';
import { useT } from '../i18n';
import { dayKey } from '../lib/date';
import { lastDays, streakOf } from '../lib/quran';
import { MUSHAF_PAGES, useApp } from '../store/app';
import { BarChart } from '../ui/Charts';
import { Badge, Card, Field, Icon, ProgressBar, SectionTitle, Stepper } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { GOLD } from '../ui/QuranCard';
import { Ring } from '../ui/Ring';
import { Screen } from '../ui/Screen';
import { Txt } from '../ui/Txt';

/** Quran reading: log pages, set the daily goal and the current page in the mushaf. */
export default function QuranScreen() {
  const { t, row } = useT();
  const quran = useApp((s) => s.quran);
  const addPages = useApp((s) => s.addQuranPages);
  const setQuran = useApp((s) => s.setQuran);
  const today = quran.log[dayKey()] ?? 0;
  const reached = today >= quran.goal;
  const streak = streakOf(quran.log, quran.goal);
  const week = lastDays(quran.log, 7);
  const [pageText, setPageText] = useState(String(quran.position));
  useEffect(() => { setPageText(String(quran.position)); }, [quran.position]);

  const add = (n: number) => {
    const willReach = !reached && today + n >= quran.goal;
    addPages(n);
    haptic(willReach ? 'success' : 'light');
  };
  const commitPage = (text: string) => {
    setPageText(text);
    const p = Number(text.replace(/\D/g, ''));
    if (Number.isFinite(p) && p >= 0 && p <= MUSHAF_PAGES) setQuran({ position: p });
  };

  return (
    <Screen title={t.quran.title} back right={streak > 0 ? <Badge label={t.quran.streak(streak)} tone="amber" icon="fire" /> : undefined}>
      {/* Today */}
      <MView entering={enter(0)}>
        <Card className="items-center gap-3 py-5">
          <Ring size={150} stroke={13} progress={today / quran.goal} color={GOLD} track="#FEF3C7">
            <Txt weight="black" align="center" className="text-[40px] leading-[48px] text-sand-900">{today}</Txt>
            <Txt align="center" className="text-xs text-sand-600">/ {t.quran.pagesN(quran.goal)}</Txt>
          </Ring>
          {reached && (
            <MView entering={ZoomIn.springify()}>
              <Badge label={t.quran.done} tone="green" icon="check" />
            </MView>
          )}
          <View className={`${row} items-center gap-2`}>
            <Stepper canMinus={quran.goal > 1} onMinus={() => setQuran({ goal: Math.max(1, quran.goal - 1) })}
              onPlus={() => setQuran({ goal: Math.min(60, quran.goal + 1) })}
              label={<Txt weight="semibold" className="px-1 text-sm text-sand-700">{t.quran.goal(quran.goal)}</Txt>} />
          </View>
        </Card>
      </MView>

      {/* Add pages */}
      <SectionTitle title={t.quran.addPages} />
      <MView entering={enter(1)} className={`${row} gap-2`}>
        {([1, 5] as const).map((n) => (
          <PressScale key={n} onPress={() => add(n)} className={`${row} flex-1 items-center justify-center gap-1 rounded-2xl py-3.5`}
            style={{ backgroundColor: GOLD }}>
            <Icon name="plus" size={18} color="#FFFFFF" />
            <Txt weight="bold" className="text-[15px] text-white">{t.quran.pagesN(n)}</Txt>
          </PressScale>
        ))}
        <PressScale onPress={() => add(20)} className="flex-1 items-center justify-center rounded-2xl bg-amber-50 py-3.5">
          <Txt weight="bold" className="text-[15px] text-amber-800">{t.quran.juz}</Txt>
        </PressScale>
        <PressScale onPress={() => addPages(-1)} disabled={today <= 0} accessibilityLabel="−1"
          className="w-12 items-center justify-center rounded-2xl bg-amber-50">
          <Icon name="undo-variant" size={20} color="#92400E" />
        </PressScale>
      </MView>

      {/* Mushaf position */}
      <SectionTitle title={t.quran.mushaf} />
      <MView entering={enter(2)}>
        <Card className="gap-3">
          <View className={`${row} items-center justify-between`}>
            <Txt weight="black" className="text-lg text-sand-900">{t.quran.page(quran.position, MUSHAF_PAGES)}</Txt>
            {quran.khatmas > 0 && <Badge label={t.quran.khatmas(quran.khatmas)} tone="amber" icon="star-crescent" />}
          </View>
          <ProgressBar value={quran.position / MUSHAF_PAGES} color={GOLD} track="#FEF3C7" height={8} />
          <View className={`${row} items-center gap-3`}>
            <Txt weight="semibold" className="text-sm text-sand-700">{t.quran.currentPage}</Txt>
            <View className="flex-1">
              <Field value={pageText} onChangeText={commitPage} keyboardType="number-pad" suffix={`/ ${MUSHAF_PAGES}`}
                style={{ paddingVertical: 8 }} />
            </View>
            <Stepper canMinus={quran.position > 0}
              onMinus={() => setQuran({ position: Math.max(0, quran.position - 1) })}
              onPlus={() => setQuran({ position: Math.min(MUSHAF_PAGES, quran.position + 1) })} />
          </View>
        </Card>
      </MView>

      {/* History */}
      <SectionTitle title={t.quran.last7} />
      <MView entering={enter(3)}>
        <Card>
          <BarChart values={week.map((d) => d.pages)} labels={week.map((d) => t.days[d.weekday]!)} color={GOLD}
            highlight={week.length - 1} height={90} renderValue={(v) => String(v)} />
        </Card>
      </MView>
    </Screen>
  );
}
