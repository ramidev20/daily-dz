import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { PRODUCTS, RECIPES } from '../../data/catalog';
import { usePriceOf } from '../../data/prices';
import { useT } from '../../i18n';
import { macroTargets, proteinValue, totalsOf } from '../../lib/calc';
import { formatNum } from '../../lib/format';
import { useMoney } from '../../lib/money';
import { useApp } from '../../store/app';
import { SEMANTIC, useTheme } from '../../theme';
import { GrowBar } from '../../ui/Charts';
import { Card, Icon, IconBubble, SectionTitle } from '../../ui/kit';
import { enter, MView, PressScale } from '../../ui/motion';
import { ProfileButton } from '../../ui/ProfileButton';
import { Ring } from '../../ui/Ring';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Txt } from '../../ui/Txt';

export default function NutritionScreen() {
  const { t, row, rtl, name } = useT();
  const money = useMoney();
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  const priceOf = usePriceOf();
  const c = useTheme();
  const targets = macroTargets(profile);
  const board = useMemo(() => proteinValue(PRODUCTS, priceOf).slice(0, 7), [priceOf]);
  const top = board[0]?.value ?? 1;

  return (
    <Screen title={t.nutrition.title} right={<ProfileButton />}>
      <MView entering={enter(0)}>
        <Card>
          <Txt weight="bold" className="mb-3 text-base text-sand-900">{t.nutrition.targets}</Txt>
          <Segmented value={profile.goal} onChange={(goal) => setProfile({ goal })}
            options={[
              { value: 'cut', label: t.nutrition.goals.cut, icon: 'trending-down' },
              { value: 'maintain', label: t.nutrition.goals.maintain, icon: 'scale-balance' },
              { value: 'bulk', label: t.nutrition.goals.bulk, icon: 'arm-flex-outline' },
            ]} />
          <View className={`${row} mt-5 items-center gap-5`}>
            <Ring size={124} stroke={12} progress={1} color={SEMANTIC.kcal} track="#FFEDD5">
              <MView key={targets.kcal} entering={FadeIn.duration(300)} className="items-center">
                <Txt weight="black" align="center" className="text-[26px] leading-8 text-sand-900">{targets.kcal}</Txt>
                <Txt align="center" className="text-xs text-sand-500">{t.nutrition.perDay}</Txt>
              </MView>
            </Ring>
            <View className="flex-1 gap-3">
              {([['protein', targets.protein, SEMANTIC.protein], ['carbs', targets.carbs, SEMANTIC.carbs], ['fat', targets.fat, SEMANTIC.fat]] as const).map(([k, g, col]) => (
                <View key={k} className={`${row} items-center gap-2.5`}>
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col }} />
                  <Txt className="flex-1 text-sm text-sand-600">{t.nutrition[k]}</Txt>
                  <Txt weight="black" className="text-base text-sand-900">{g} g</Txt>
                </View>
              ))}
            </View>
          </View>
          <PressScale onPress={() => router.push('/profile')} feedback="select" className={`${row} mt-4 items-center gap-1.5 self-start`}>
            <Icon name="account-edit-outline" size={16} color={c[700]} />
            <Txt weight="semibold" className="text-xs text-brand-700">
              {profile.weightKg} kg · {profile.heightCm} cm · {t.profile.activities[profile.activity]}
            </Txt>
          </PressScale>
        </Card>
      </MView>

      {/* Meal prep lives on its own page; here a compact entry with a preview strip */}
      <MView entering={enter(1)} className="mt-3">
        <Card className="gap-3">
          <PressScale onPress={() => router.push('/recipes')} feedback="select" scaleTo={0.99} className={`${row} items-center gap-3`}>
            <IconBubble icon="pot-steam-outline" bg={c[50]} color={c[700]} size={44} />
            <View className="flex-1">
              <Txt weight="bold" className="text-base text-sand-900">{t.nutrition.mealPrep}</Txt>
              <Txt className="text-xs text-sand-600">{t.nutrition.recipesCount(RECIPES.length)} · {t.nutrition.recipesSub}</Txt>
            </View>
            <Icon name="chevron-right" size={22} color="#A8A397" flip />
          </PressScale>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-3.5"
            contentContainerStyle={{ paddingHorizontal: 14, gap: 10, flexDirection: rtl ? 'row-reverse' : 'row' }}>
            {RECIPES.map((r) => {
              const tot = totalsOf(r.items, priceOf);
              return (
                <PressScale key={r.id} onPress={() => router.push({ pathname: '/recipes', params: { id: r.id } })} feedback="select"
                  className="w-36 gap-1.5 rounded-2xl p-3" style={{ backgroundColor: r.color[0] }}>
                  <Icon name={r.icon} size={22} color={r.color[1]} />
                  <Txt weight="bold" numberOfLines={2} className="text-[13px] leading-[18px] text-sand-900">{t.nutrition.recipes[r.id]}</Txt>
                  <Txt weight="semibold" className="text-[11px] text-sand-700">
                    {money.fmt(tot.cost / r.portions)} · {Math.round(tot.protein / r.portions)} {t.units.g}
                  </Txt>
                </PressScale>
              );
            })}
          </ScrollView>
        </Card>
      </MView>

      <SectionTitle title={t.nutrition.leaderboard} />
      <MView entering={enter(2)}>
        <Card className="gap-3.5">
          <Txt className="text-xs text-sand-500">{t.nutrition.leaderboardSub} · {t.basket.proteinPer(money.fmtDisplay(money.refDisplay))}</Txt>
          {board.map(({ product, value }, i) => (
            <PressScale key={product.id} onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })} feedback={false} scaleTo={0.98} className="gap-1.5">
              <View className={`${row} items-center justify-between gap-2`}>
                <View className={`${row} flex-1 items-center gap-2`}>
                  <Txt weight="black" className="w-5 text-sm text-sand-400">{i + 1}</Txt>
                  <Icon name={product.icon} size={18} color={c[700]} />
                  <Txt weight="semibold" numberOfLines={1} className="flex-1 text-sm text-sand-800">{name(product)}</Txt>
                </View>
                <Txt weight="black" className="text-sm text-brand-800">{formatNum((value * money.toBase(money.refDisplay)) / 100, t)} {t.units.g}</Txt>
              </View>
              <GrowBar value={value / top} color={i === 0 ? c[600] : c[300]} delay={150 + i * 90} />
            </PressScale>
          ))}
        </Card>
      </MView>
    </Screen>
  );
}

