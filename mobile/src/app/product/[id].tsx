import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FadeInDown, FadeOutDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CAT_COLORS, isFood, PRODUCT_BY_ID } from '../../data/catalog';
import { changePct, demoHistory, usePriceOf } from '../../data/prices';
import type { Market } from '../../data/types';
import { useT } from '../../i18n';
import { macrosOf, proteinShare } from '../../lib/calc';
import { formatNum, formatPct, formatQty, unitLabel } from '../../lib/format';
import { useMoney } from '../../lib/money';
import { useApp, useToast } from '../../store/app';
import { SEMANTIC, useTheme } from '../../theme';
import { AreaChart, GrowBar } from '../../ui/Charts';
import { Badge, Button, Card, EmptyState, Icon, IconBubble, SHADOW, Stepper } from '../../ui/kit';
import { enter, haptic, MView, PressScale } from '../../ui/motion';
import { Column, ModalHeader } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Txt } from '../../ui/Txt';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = PRODUCT_BY_ID[id ?? ''];
  const { t, row, locale, name } = useT();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const defaultMarket = useApp((s) => s.settings.market);
  const qty = useApp((s) => (id ? s.basket[id] ?? 0 : 0));
  const changeQty = useApp((s) => s.changeQty);
  const toast = useToast((s) => s.show);
  const priceOf = usePriceOf();
  const c = useTheme();
  const [market, setMarket] = useState<Market>(defaultMarket);
  const [range, setRange] = useState<'7' | '30' | '60'>('30');

  const history = useMemo(() => (product ? demoHistory(product, market, Number(range)) : []), [product, market, range]);

  if (!product) {
    return (
      <View className="flex-1 bg-sand-100">
        <ModalHeader title="" back />
        <EmptyState icon="help-circle-outline" title="404" />
      </View>
    );
  }

  const [bg, fg] = CAT_COLORS[product.cat];
  const souk = priceOf(product.id, 'souk');
  const sup = priceOf(product.id, 'supermarket');
  const soukP = souk.fallback ? null : souk.quote?.dzd ?? null;
  const supP = sup.fallback ? null : sup.quote?.dzd ?? null;
  const cheaper: Market | null = soukP && supP ? (soukP <= supP ? 'souk' : 'supermarket') : null;
  const values = history.map((h) => h.dzd);
  const stats = values.length
    ? { min: Math.min(...values), max: Math.max(...values), avg: values.reduce((a, b) => a + b, 0) / values.length }
    : null;
  const per = macrosOf(product, 1);
  const quote = priceOf(product.id, market).quote;
  const proteinPerRef = quote ? (per.protein / quote.dzd) * money.toBase(money.refDisplay) : 0;
  const unit = unitLabel(product.unit, t);
  const otherName = locale === 'fr' ? product.nameAr : product.nameFr;

  const add = () => {
    changeQty(product.id, product.step);
    if (!qty) toast(t.product.added);
  };

  const marketCard = (m: Market, price: number | null) => {
    const ch = changePct(demoHistory(product, m, 30), 7);
    const active = market === m;
    const manual = (m === 'souk' ? souk : sup).quote?.basis === 'manual' && price !== null;
    return (
      <PressScale onPress={() => setMarket(m)} feedback="select" scaleTo={0.97}
        className={`flex-1 rounded-3xl border-2 bg-white p-4 ${active ? 'border-brand-600' : 'border-transparent'}`} style={SHADOW}>
        <View className={`${row} items-center justify-between`}>
          <Icon name={m === 'souk' ? 'storefront-outline' : 'cart-outline'} size={22} color={active ? c[700] : '#78746A'} />
          {cheaper === m && <MView entering={ZoomIn.springify()}><Badge label={t.product.cheaper} tone="green" /></MView>}
          {manual && cheaper !== m && <Badge label={t.prices.mine} tone="brand" icon="pencil" />}
        </View>
        <Txt weight="semibold" className="mt-2 text-xs text-sand-500">{t.markets[m]}</Txt>
        <Txt weight="black" className="text-xl text-sand-900">{price ? money.fmt(price) : t.product.notSold}</Txt>
        {manual ? (
          <Txt weight="semibold" className="text-[11px] text-brand-700">{t.prices.mine}</Txt>
        ) : price !== null && (
          <Txt weight="semibold" className="text-[11px]" style={{ color: ch > 0.5 ? SEMANTIC.up : ch < -0.5 ? SEMANTIC.down : SEMANTIC.flat }}>
            {formatPct(ch, t)} · {t.prices.week}
          </Txt>
        )}
      </PressScale>
    );
  };

  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={name(product)} back
        right={
          <PressScale onPress={() => router.push({ pathname: '/report', params: { id: product.id } })} accessibilityLabel={t.product.report}
            className="h-10 w-10 items-center justify-center rounded-full bg-white" style={{ boxShadow: '0px 1px 3px rgba(0,0,0,0.08)' }}>
            <Icon name="tag-plus-outline" size={20} color={c[700]} />
          </PressScale>
        } />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Column>
          {/* Hero */}
          <MView entering={enter(0)} className="items-center pb-2 pt-3">
            <MView entering={ZoomIn.delay(80).springify().damping(12)}>
              <IconBubble icon={product.icon} bg={bg} color={fg} size={88} />
            </MView>
            <Txt weight="black" align="center" className="mt-3 text-2xl text-sand-900">{name(product)}</Txt>
            <Txt align="center" className="text-sm text-sand-500">{otherName} · /{unit}</Txt>
            <View className={`${row} mt-2 gap-2`}>
              <Badge label={t.categories[product.cat]} tone="gray" />
              {product.volatility === 0 && <Badge label={t.product.regulated} tone="blue" icon="lock-outline" />}
            </View>
          </MView>

          <MView entering={enter(1)} className={`${row} mt-4 gap-3`}>
            {marketCard('souk', soukP)}
            {marketCard('supermarket', supP)}
          </MView>

          <MView entering={enter(1)}>
            <PressScale onPress={() => router.push({ pathname: '/adjust', params: { id: product.id } })} feedback="select"
              className={`${row} mt-3 items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-300 bg-brand-50 py-3`}>
              <Icon name="pencil-outline" size={18} color={c[700]} />
              <Txt weight="bold" className="text-sm text-brand-800">{t.product.adjust}</Txt>
            </PressScale>
          </MView>

          {/* Chart */}
          <MView entering={enter(2)} className="mt-4">
            <Card>
              <View className={`${row} items-center justify-between`}>
                <Txt weight="bold" className="text-base text-sand-900">{t.product.chart}</Txt>
                <Badge label={t.markets[market]} tone="brand" icon={market === 'souk' ? 'storefront-outline' : 'cart-outline'} />
              </View>
              <View className="my-3">
                <AreaChart data={history} height={170} color={fg} id={`p-${product.id}`} />
              </View>
              <Segmented value={range} onChange={setRange}
                options={(['7', '30', '60'] as const).map((v) => ({ value: v, label: t.product.range(Number(v)) }))} />
              {stats && (
                <View className={`${row} mt-4 justify-between`}>
                  {([['min', stats.min], ['avg', stats.avg], ['max', stats.max]] as const).map(([k, v]) => (
                    <View key={k} className="flex-1 items-center">
                      <Txt className="text-xs text-sand-500">{t.product[k]}</Txt>
                      <Txt weight="bold" className="text-[15px] text-sand-900">{money.fmt(v)}</Txt>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          </MView>

          {/* Nutrition (food only) */}
          {isFood(product) && <MView entering={enter(3)} className="mt-4">
            <Card>
              <View className={`${row} items-baseline justify-between`}>
                <Txt weight="bold" className="text-base text-sand-900">{t.product.nutrition}</Txt>
                <Txt className="text-xs text-sand-500">{t.product.per100}</Txt>
              </View>
              <Txt weight="black" className="mt-1 text-3xl text-sand-900">{product.per100g.kcal} <Txt className="text-base text-sand-500">kcal</Txt></Txt>
              <View className="mt-3 gap-3">
                {([['protein', product.per100g.protein, SEMANTIC.protein], ['carbs', product.per100g.carbs, SEMANTIC.carbs], ['fat', product.per100g.fat, SEMANTIC.fat]] as const).map(([k, v, col], i) => (
                  <View key={k} className="gap-1">
                    <View className={`${row} justify-between`}>
                      <Txt weight="semibold" className="text-sm text-sand-700">{t.nutrition[k]}</Txt>
                      <Txt weight="bold" className="text-sm text-sand-900">{v} g</Txt>
                    </View>
                    <GrowBar value={Math.min(1, v / 100)} color={col} delay={200 + i * 120} />
                  </View>
                ))}
              </View>
              <View className={`${row} mt-4 gap-3`}>
                <View className="flex-1 rounded-2xl bg-brand-50 p-3">
                  <Txt className="text-xs text-brand-800">{t.product.proteinPer(money.fmtDisplay(money.refDisplay))}</Txt>
                  <Txt weight="black" className="text-xl text-brand-900">{formatNum(proteinPerRef, t)} {t.units.g}</Txt>
                </View>
                <View className="flex-1 rounded-2xl bg-sand-100 p-3">
                  <Txt className="text-xs text-sand-600">{t.product.density}</Txt>
                  <Txt weight="black" className="text-xl text-sand-900">{Math.round(proteinShare(product) * 100)}%</Txt>
                </View>
              </View>
            </Card>
          </MView>}
        </Column>
      </ScrollView>

      {/* Sticky action bar */}
      <View className="absolute bottom-0 left-0 right-0 px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 14) }}>
        <Column>
          {qty > 0 ? (
            <MView key="in" entering={FadeInDown.springify()} exiting={FadeOutDown}
              className={`${row} items-center justify-between rounded-3xl bg-brand-800 p-3`} style={{ boxShadow: '0px 10px 30px rgba(0,0,0,0.25)' }}>
              <View className="px-2">
                <Txt className="text-xs text-brand-100">{t.product.inBasket}</Txt>
                <Txt weight="black" className="text-lg text-white">
                  {formatQty(qty, product.unit, t)} · {quote ? money.fmt(quote.dzd * qty) : '—'}
                </Txt>
              </View>
              <Stepper dark canMinus onMinus={() => { changeQty(product.id, -product.step); haptic('light'); }} onPlus={() => changeQty(product.id, product.step)} />
            </MView>
          ) : (
            <MView key="out" entering={FadeInDown.springify()} exiting={FadeOutDown}>
              <Button label={t.product.addToBasket} icon="basket-plus-outline" onPress={add} />
            </MView>
          )}
        </Column>
      </View>
    </View>
  );
}
