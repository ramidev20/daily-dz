import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { PRODUCT_BY_ID, PRODUCTS, RECIPES, type Recipe } from '../../data/catalog';
import { usePriceOf } from '../../data/prices';
import { useT } from '../../i18n';
import { macroTargets, proteinValue, totalsOf, type PriceOf } from '../../lib/calc';
import { formatNum, formatQty } from '../../lib/format';
import { useMoney } from '../../lib/money';
import { useApp, useToast } from '../../store/app';
import { SEMANTIC, useTheme } from '../../theme';
import { GrowBar } from '../../ui/Charts';
import { Badge, Button, Card, Icon, IconBubble, SectionTitle } from '../../ui/kit';
import { enter, haptic, MView, PressScale, SPRING } from '../../ui/motion';
import { ProfileButton } from '../../ui/ProfileButton';
import { Ring } from '../../ui/Ring';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Txt } from '../../ui/Txt';

export default function NutritionScreen() {
  const { t, row, name } = useT();
  const money = useMoney();
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  const market = useApp((s) => s.settings.market);
  const priceOf = usePriceOf();
  const c = useTheme();
  const targets = macroTargets(profile);
  const board = useMemo(() => proteinValue(PRODUCTS, market, priceOf).slice(0, 7), [market, priceOf]);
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

      <SectionTitle title={t.nutrition.mealPrep} />
      <View className="gap-3">
        {RECIPES.map((r, i) => (
          <MView key={r.id} entering={enter(i + 1)} layout={LinearTransition.springify()}>
            <RecipeCard recipe={r} priceOf={priceOf} market={market} />
          </MView>
        ))}
      </View>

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

function RecipeCard({ recipe, priceOf, market }: { recipe: Recipe; priceOf: PriceOf; market: 'souk' | 'supermarket' }) {
  const { t, row, locale, name } = useT();
  const addItems = useApp((s) => s.addItems);
  const toast = useToast((s) => s.show);
  const [open, setOpen] = useState(false);
  const c = useTheme();
  const money = useMoney();
  const tot = totalsOf(recipe.items, market, priceOf);
  const n = recipe.portions;
  const rot = useSharedValue(0);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const toggle = () => { rot.value = withSpring(open ? 0 : 180, SPRING); setOpen(!open); };

  return (
    <Card>
      <PressScale onPress={toggle} feedback="select" scaleTo={0.99} className={`${row} items-center gap-3`}>
        <IconBubble icon={recipe.icon} bg={recipe.color[0]} color={recipe.color[1]} size={50} />
        <View className="flex-1">
          <Txt weight="bold" numberOfLines={1} className="text-base text-sand-900">{t.nutrition.recipes[recipe.id]}</Txt>
          <View className={`${row} mt-0.5 items-center gap-2`}>
            <Badge label={t.nutrition.portions(n)} tone="gray" icon="silverware-fork-knife" />
            <Txt weight="semibold" className="text-xs text-sand-500">{money.fmt(tot.cost)}</Txt>
          </View>
        </View>
        <MView style={chevron}><Icon name="chevron-down" size={24} color="#A8A397" /></MView>
      </PressScale>

      <View className={`${row} mt-4 gap-2`}>
        {([
          [money.fmt(tot.cost / n), t.nutrition.perPortion, 'cash', c[700]],
          [`${Math.round(tot.kcal / n)}`, 'kcal', 'fire', SEMANTIC.kcal],
          [`${Math.round(tot.protein / n)} ${t.units.g}`, t.nutrition.protein, 'arm-flex', SEMANTIC.protein],
        ] as const).map(([v, label, icon, color]) => (
          <View key={label} className="flex-1 items-center rounded-2xl bg-sand-50 py-2.5">
            <Icon name={icon} size={18} color={color} />
            <Txt weight="black" align="center" className="mt-0.5 text-[15px] text-sand-900">{v}</Txt>
            <Txt align="center" className="text-[11px] text-sand-500">{label}</Txt>
          </View>
        ))}
      </View>

      {open && (
        <MView entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} className="mt-4 gap-2">
          {Object.entries(recipe.items).map(([id, q]) => {
            const p = PRODUCT_BY_ID[id];
            if (!p) return null;
            const quote = priceOf(id, market).quote;
            return (
              <View key={id} className={`${row} items-center gap-2.5`}>
                <Icon name={p.icon} size={18} color="#78746A" />
                <Txt className="flex-1 text-sm text-sand-700">{name(p)}</Txt>
                <Txt weight="semibold" className="text-sm text-sand-500">{formatQty(q, p.unit, t)}</Txt>
                <Txt weight="bold" className="w-20 text-sm text-sand-900" align="end">{quote ? money.fmt(quote.dzd * q) : '—'}</Txt>
              </View>
            );
          })}
          <Button className="mt-2" label={t.nutrition.addIngredients} icon="basket-plus-outline"
            onPress={() => { addItems(recipe.items); haptic('success'); toast(t.nutrition.added); }} />
        </MView>
      )}
    </Card>
  );
}
