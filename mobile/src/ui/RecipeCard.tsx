import { useState } from 'react';
import { View } from 'react-native';
import { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { PRODUCT_BY_ID, type Recipe } from '../data/catalog';
import { usePriceOf } from '../data/prices';
import { useT } from '../i18n';
import { totalsOf } from '../lib/calc';
import { formatQty } from '../lib/format';
import { useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { SEMANTIC, useTheme } from '../theme';
import { Badge, Button, Card, Icon, IconBubble } from './kit';
import { haptic, MView, PressScale, SPRING } from './motion';
import { Txt } from './Txt';

/** Expandable meal-prep recipe: cost / kcal / protein per portion, ingredients, add-to-basket. */
export function RecipeCard({ recipe, initiallyOpen = false }: { recipe: Recipe; initiallyOpen?: boolean }) {
  const { t, row, name } = useT();
  const addItems = useApp((s) => s.addItems);
  const toast = useToast((s) => s.show);
  const priceOf = usePriceOf();
  const [open, setOpen] = useState(initiallyOpen);
  const c = useTheme();
  const money = useMoney();
  const tot = totalsOf(recipe.items, priceOf);
  const n = recipe.portions;
  const rot = useSharedValue(initiallyOpen ? 180 : 0);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const toggle = () => { rot.value = withSpring(open ? 0 : 180, SPRING); setOpen(!open); };

  return (
    <Card>
      <PressScale onPress={toggle} feedback="select" scaleTo={0.99} className={`${row} items-center gap-3`}>
        <IconBubble icon={recipe.icon} bg={recipe.color[0]} color={recipe.color[1]} size={48} />
        <View className="flex-1">
          <Txt weight="bold" numberOfLines={1} className="text-base text-sand-900">{t.nutrition.recipes[recipe.id]}</Txt>
          <View className={`${row} mt-0.5 items-center gap-2`}>
            <Badge label={t.nutrition.portions(n)} tone="gray" icon="silverware-fork-knife" />
            <Txt weight="semibold" className="text-xs text-sand-600">{money.fmt(tot.cost)}</Txt>
          </View>
        </View>
        <MView style={chevron}><Icon name="chevron-down" size={24} color="#A8A397" /></MView>
      </PressScale>

      <View className={`${row} mt-3 gap-2`}>
        {([
          [money.fmt(tot.cost / n), t.nutrition.perPortion, 'cash', c[700]],
          [`${Math.round(tot.kcal / n)}`, 'kcal', 'fire', SEMANTIC.kcal],
          [`${Math.round(tot.protein / n)} ${t.units.g}`, t.nutrition.protein, 'arm-flex', SEMANTIC.protein],
        ] as const).map(([v, label, icon, color]) => (
          <View key={label} className="flex-1 items-center rounded-2xl bg-sand-50 py-2">
            <Icon name={icon} size={18} color={color} />
            <Txt weight="black" align="center" className="mt-0.5 text-[15px] text-sand-900">{v}</Txt>
            <Txt align="center" className="text-[11px] text-sand-600">{label}</Txt>
          </View>
        ))}
      </View>

      {open && (
        <MView entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} className="mt-3 gap-2">
          {Object.entries(recipe.items).map(([id, q]) => {
            const p = PRODUCT_BY_ID[id];
            if (!p) return null;
            const quote = priceOf(id).quote;
            return (
              <View key={id} className={`${row} items-center gap-2.5`}>
                <Icon name={p.icon} size={18} color="#78746A" />
                <Txt className="flex-1 text-sm text-sand-700">{name(p)}</Txt>
                <Txt weight="semibold" className="text-sm text-sand-600">{formatQty(q, p.unit, t)}</Txt>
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
