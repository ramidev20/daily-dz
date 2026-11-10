import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { FadeOutLeft, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { PRODUCT_BY_ID, PRODUCTS } from '../data/catalog';
import { usePriceOf } from '../data/prices';
import { useT } from '../i18n';
import { macroTargets, proteinValue, totalsOf } from '../lib/calc';
import { formatNum, formatQty, unitLabel } from '../lib/format';
import { parseAmount, useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { SEMANTIC, useTheme } from '../theme';
import { Badge, Button, Card, EmptyState, Icon, ProgressBar, SectionTitle, SHADOW, Stepper } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { ProductRow } from '../ui/ProductRow';
import { Ring } from '../ui/Ring';
import { ProfileButton } from '../ui/ProfileButton';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { Txt, useFont } from '../ui/Txt';

/** Basket half of the Shopping tab (see app/(tabs)/market.tsx). */
export function BasketView({ switcher }: { switcher: ReactNode }) {
  const { t, row, rtl, name } = useT();
  const money = useMoney();
  const font = useFont();
  const settings = useApp((s) => s.settings);
  const checkoutBasket = useApp((s) => s.checkoutBasket);
  const setSettings = useApp((s) => s.setSettings);
  const profile = useApp((s) => s.profile);
  const basket = useApp((s) => s.basket);
  const changeQty = useApp((s) => s.changeQty);
  const clearBasket = useApp((s) => s.clearBasket);
  const toast = useToast((s) => s.show);
  const priceOf = usePriceOf();
  const c = useTheme();
  const [budgetText, setBudgetText] = useState(money.toInput(settings.dailyBudget));
  const [confirmClear, setConfirmClear] = useState(false);
  // Re-sync the field when the currency (or rate) changes elsewhere
  useEffect(() => { setBudgetText(money.toInput(settings.dailyBudget)); }, [money.currency.code, money.basePerUnit]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => totalsOf(basket, settings.market, priceOf), [basket, settings.market, priceOf]);
  const targets = macroTargets(profile);
  // protein per "reference amount" of the user's currency (≈100 DZD, at least 1 unit)
  const refBase = money.toBase(money.refDisplay);
  const best = useMemo(() => proteinValue(PRODUCTS, settings.market, priceOf).slice(0, 5), [settings.market, priceOf]);
  const budget = settings.dailyBudget;
  const left = budget - totals.cost;
  const ids = Object.keys(basket);

  const commitBudget = (v: string) => {
    const clean = v.replace(/[^\d.,]/g, '').slice(0, 10);
    setBudgetText(clean);
    setSettings({ dailyBudget: money.toBase(parseAmount(clean)) });
  };

  const checkout = () => {
    checkoutBasket(totals.cost, t.basket.note(ids.length));
    haptic('success');
    toast(t.basket.checkoutDone);
  };

  return (
    <Screen
      title={t.tabs.market}
      right={<View className={`${row} items-center gap-2`}>{ids.length > 0 && (
        <PressScale
          onPress={() => { if (confirmClear) { clearBasket(); setConfirmClear(false); haptic('medium'); } else { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 2500); } }}
          className={`${row} items-center gap-1 rounded-full px-3 py-2 ${confirmClear ? 'bg-rose-600' : 'bg-rose-50'}`}>
          <Icon name="trash-can-outline" size={16} color={confirmClear ? '#FFFFFF' : '#BE123C'} />
          <Txt weight="bold" className={`text-xs ${confirmClear ? 'text-white' : 'text-rose-700'}`}>{confirmClear ? t.common.tapAgain : t.basket.clear}</Txt>
        </PressScale>
      )}<ProfileButton /></View>}
    >
      {switcher}

      {/* Budget hero */}
      <MView entering={enter(0)}>
        <LinearGradient colors={left < 0 ? ['#4C0519', '#9F1239', '#E11D48'] : [c[950], c[800], c[600]]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 20, ...SHADOW }}>
          <View className={`${row} items-center justify-between`}>
            <Txt weight="semibold" className="text-sm text-white/80">{t.basket.budget}</Txt>
            <View className={`${row} items-center rounded-xl bg-black/20 px-3`}>
              <TextInput
                value={budgetText}
                onChangeText={commitBudget}
                keyboardType="decimal-pad"
                accessibilityLabel={t.basket.budget}
                style={{ minWidth: 64, paddingVertical: 6, color: '#FFFFFF', fontSize: 18, ...font('black'), textAlign: rtl ? 'left' : 'right' }}
              />
              <Txt weight="semibold" className="ms-1 text-sm text-white/80">{money.symbol}</Txt>
            </View>
          </View>
          <View className="mt-4">
            <ProgressBar value={budget ? totals.cost / budget : 0} color={left < 0 ? '#FECDD3' : totals.cost / budget > 0.85 ? '#FCD34D' : c[300]} track="rgba(0,0,0,0.25)" height={10} />
          </View>
          <View className={`${row} mt-4 justify-between`}>
            <View>
              <Txt className="text-xs text-white/70">{t.basket.spent}</Txt>
              <MView key={`c${totals.cost}`} entering={ZoomIn.duration(220)}>
                <Txt weight="black" className="text-[28px] leading-10 text-white">{money.fmt(totals.cost)}</Txt>
              </MView>
            </View>
            <View className={rtl ? 'items-start' : 'items-end'}>
              <Txt className="text-xs text-white/70">{left < 0 ? t.basket.over : t.basket.left}</Txt>
              <Txt weight="black" className="text-[28px] leading-10 text-white">{money.fmt(Math.abs(left))}</Txt>
            </View>
          </View>
        </LinearGradient>
      </MView>

      <MView entering={enter(1)} className="mt-4">
        <Segmented value={settings.market} onChange={(m) => setSettings({ market: m })}
          options={[{ value: 'souk', label: t.markets.souk, icon: 'storefront-outline' }, { value: 'supermarket', label: t.markets.supermarket, icon: 'cart-outline' }]} />
      </MView>

      {/* Macros vs targets */}
      <MView entering={enter(2)} className="mt-4">
        <Card>
          <View className={`${row} justify-between`}>
            {([
              ['kcal', totals.kcal, targets.kcal, SEMANTIC.kcal, ''],
              ['protein', totals.protein, targets.protein, SEMANTIC.protein, 'g'],
              ['carbs', totals.carbs, targets.carbs, SEMANTIC.carbs, 'g'],
              ['fat', totals.fat, targets.fat, SEMANTIC.fat, 'g'],
            ] as const).map(([k, v, target, color, u], i) => (
              <View key={k} className="items-center gap-1.5">
                <Ring size={64} stroke={7} progress={target ? v / target : 0} color={color} delay={i * 90}>
                  <Txt weight="black" align="center" className="text-[13px] text-sand-900">{Math.round(v)}{u}</Txt>
                </Ring>
                <Txt weight="semibold" align="center" className="text-[11px] text-sand-500">{t.nutrition[k]}</Txt>
              </View>
            ))}
          </View>
        </Card>
      </MView>

      {/* Best protein value */}
      <SectionTitle title={t.basket.bestValue} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 10, flexDirection: rtl ? 'row-reverse' : 'row' }}>
        {best.map(({ product, value }, i) => (
          <MView key={product.id} entering={enter(i)}>
            <PressScale onPress={() => { changeQty(product.id, product.step); toast(`+ ${name(product)}`); }}
              className="w-36 rounded-3xl border border-brand-100 bg-brand-50 p-3.5">
              <View className={`${row} items-center justify-between`}>
                <Icon name={product.icon} size={22} color={c[700]} />
                <Icon name="plus-circle" size={20} color={c[800]} />
              </View>
              <Txt weight="bold" numberOfLines={1} className="mt-2 text-sm text-brand-900">{name(product)}</Txt>
              <Txt weight="black" className="text-lg text-brand-800">{formatNum((value * refBase) / 100, t)}</Txt>
              <Txt className="text-[10px] text-brand-700">{t.basket.proteinPer(money.fmtDisplay(money.refDisplay))}</Txt>
            </PressScale>
          </MView>
        ))}
      </ScrollView>

      {/* Items */}
      <SectionTitle title={`${t.basket.items} (${ids.length})`} action={`+ ${t.common.add}`} onAction={() => router.push('/add-items')} />
      {ids.length === 0 ? (
        <Card><EmptyState icon="basket-outline" title={t.basket.empty} sub={t.basket.emptySub} action={t.basket.addProducts} onAction={() => router.push('/add-items')} /></Card>
      ) : (
        <View className="gap-2.5">
          {ids.map((id) => {
            const p = PRODUCT_BY_ID[id];
            if (!p) return null;
            const q = basket[id]!;
            const { quote, fallback } = priceOf(id, settings.market);
            return (
              <MView key={id} entering={ZoomIn.springify().damping(16)} exiting={FadeOutLeft.duration(200)} layout={LinearTransition.springify()}>
                <ProductRow
                  product={p}
                  onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
                  sub={`${formatQty(q, p.unit, t)} · ${quote ? money.fmt(quote.dzd) : '—'}/${unitLabel(p.unit, t)}`}
                  badges={
                    <View className={`${row} items-center gap-2`}>
                      <Txt weight="black" className="text-sm text-brand-800">{quote ? money.fmt(quote.dzd * q) : '—'}</Txt>
                      {quote?.basis === 'manual' && <Badge label={t.prices.mine} tone="brand" icon="pencil" />}
                      {fallback && <Badge label={`≈ ${t.prices.otherMarket}`} tone="amber" />}
                    </View>
                  }
                  trailing={<Stepper canMinus onMinus={() => changeQty(id, -p.step)} onPlus={() => changeQty(id, p.step)} />}
                />
              </MView>
            );
          })}
          <MView entering={enter(2)} layout={LinearTransition.springify()} className="mt-3">
            <Button label={`${t.basket.checkout} · ${money.fmt(totals.cost)}`} icon="basket-check-outline" onPress={checkout} />
          </MView>
        </View>
      )}
    </Screen>
  );
}
