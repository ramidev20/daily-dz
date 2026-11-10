import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { FadeIn, LinearTransition } from 'react-native-reanimated';
import { CATEGORIES, PRODUCT_BY_ID, PRODUCTS, REFERENCE_BASKET } from '../data/catalog';
import { changePct, demoHistory, usePriceOf, usePrices } from '../data/prices';
import type { Category, PricePoint } from '../data/types';
import { useT } from '../i18n';
import { totalsOf } from '../lib/calc';
import { formatPct, unitLabel } from '../lib/format';
import { useMoney } from '../lib/money';
import { productSearchText } from '../i18n';
import { useApp } from '../store/app';
import { SEMANTIC, useTheme } from '../theme';
import { AreaChart, Sparkline } from '../ui/Charts';
import { Badge, Chip, EmptyState, Field, Icon, SHADOW } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { ProductRow } from '../ui/ProductRow';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { ProfileButton } from '../ui/ProfileButton';
import { SourceBadge } from '../ui/SourceBadge';
import { Txt } from '../ui/Txt';

/** Prices half of the Shopping tab (see app/(tabs)/market.tsx). */
export function PricesView({ switcher }: { switcher: ReactNode }) {
  const { t, row, rtl } = useT();
  const status = usePrices((s) => s.status);
  const c = useTheme();
  const market = useApp((s) => s.settings.market);
  const money = useMoney();
  const loadPrices = usePrices((s) => s.load);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    haptic('light');
    await Promise.all([loadPrices(), new Promise((r) => setTimeout(r, 600))]);
    setRefreshing(false);
  };
  const currency = money.currency;
  const setSettings = useApp((s) => s.setSettings);
  const priceOf = usePriceOf();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');

  // Reference-basket index: today's cost + 30-day series from demo history
  const index = useMemo(() => {
    const series: PricePoint[] = [];
    const histories = Object.entries(REFERENCE_BASKET).map(([id, qty]) => [demoHistory(PRODUCT_BY_ID[id]!, market, 30), qty] as const);
    for (let i = 0; i < 30; i++) {
      let sum = 0;
      for (const [h, qty] of histories) sum += (h[i]?.dzd ?? 0) * qty;
      series.push({ day: histories[0]![0][i]?.day ?? String(i), dzd: Math.round(sum) });
    }
    return { now: totalsOf(REFERENCE_BASKET, market, priceOf).cost, series, change: changePct(series, 29) };
  }, [market, priceOf]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) &&
      (!s || productSearchText(p).includes(s)));
  }, [q, cat]);


  return (
    <Screen
      title={t.tabs.market}
      subtitle={
        <PressScale onPress={() => router.push('/currency')} feedback="select" className={`${row} items-center gap-1.5 self-start`}>
          <Txt className="text-sm">{currency.flag}</Txt>
          <Txt weight="semibold" className="text-sm text-brand-700">{currency.code} · {money.symbol}</Txt>
          <Icon name="chevron-down" size={16} color={c[700]} />
        </PressScale>
      }
      right={<View className={`${row} items-center gap-2`}><SourceBadge /><ProfileButton /></View>}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c[600]} colors={[c[600]]} />}
    >
      {switcher}

      {/* Index card */}
      <MView entering={enter(0)}>
        <LinearGradient colors={['#1A1914', '#29271F', '#3F3C35']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 28, padding: 20, ...SHADOW }}>
          <View className={`${row} items-start justify-between gap-3`}>
            <View className="flex-1">
              <Txt weight="bold" className="text-base text-white">{t.prices.indexTitle}</Txt>
              <Txt className="text-xs text-sand-300">{t.prices.indexSub}</Txt>
            </View>
            <Badge label={`${formatPct(index.change, t)} ${t.prices.vs30}`} tone={index.change > 0.5 ? 'red' : index.change < -0.5 ? 'green' : 'gray'}
              icon={index.change >= 0 ? 'trending-up' : 'trending-down'} />
          </View>
          <Txt weight="black" className="mt-2 text-[34px] leading-[46px] text-white">{money.fmt(index.now)}</Txt>
          <View className="mt-1">
            <AreaChart data={index.series} height={92} color={c[300]} id="index" />
          </View>
        </LinearGradient>
      </MView>

      <MView entering={enter(1)} className="mt-4">
        <Segmented value={market} onChange={(m) => setSettings({ market: m })}
          options={[{ value: 'souk', label: t.markets.souk, icon: 'storefront-outline' }, { value: 'supermarket', label: t.markets.supermarket, icon: 'cart-outline' }]} />
      </MView>

      <MView entering={enter(2)} className="mt-4">
        <Field value={q} onChangeText={setQ} placeholder={t.prices.searchPh} icon="magnify" autoCorrect={false} />
      </MView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mt-3"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={t.categories[c.id]} icon={c.icon} active={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>

      <View className={`${row} mt-3 items-center gap-1.5`}>
        <Icon name="gesture-tap-hold" size={14} color="#A8A397" />
        <Txt className="text-xs text-sand-400">{t.prices.longPress}</Txt>
      </View>

      <View className="mt-3 gap-2.5">
        {list.length === 0 && <EmptyState icon="magnify-close" title={t.prices.empty} />}
        {list.map((p, i) => {
          const { quote, fallback } = priceOf(p.id, market);
          const hist = demoHistory(p, market, 30);
          const ch = changePct(hist, 7);
          const color = ch > 0.5 ? SEMANTIC.up : ch < -0.5 ? SEMANTIC.down : SEMANTIC.flat;
          return (
            <MView key={p.id} entering={i < 12 ? enter(i + 3) : FadeIn} layout={LinearTransition.springify().damping(20)}>
              <ProductRow
                product={p}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })}
                onLongPress={() => { haptic('medium'); router.push({ pathname: '/adjust', params: { id: p.id } }); }}
                sub={`${t.categories[p.cat]} · /${unitLabel(p.unit, t)}`}
                badges={
                  quote?.basis === 'manual' ? <Badge label={t.prices.mine} tone="brand" icon="pencil" />
                  : fallback ? <Badge label={`≈ ${t.prices.otherMarket}`} tone="amber" />
                  : quote?.stale ? <Badge label={t.prices.stale} tone="amber" />
                  : quote?.basis === 'override' ? <Badge label={t.prices.override} tone="blue" />
                  : quote?.basis === 'national' ? <Badge label={t.prices.national} tone="gray" /> : undefined
                }
                trailing={
                  <View className={`${row} items-center gap-3`}>
                    <Sparkline data={hist} color={color} width={56} height={26} />
                    <View className="min-w-[76px] items-end" style={rtl ? { alignItems: 'flex-start' } : undefined}>
                      <Txt weight="black" className="text-[15px] text-sand-900">{quote ? money.fmt(quote.dzd) : '—'}</Txt>
                      <Txt weight="semibold" className="text-[11px]" style={{ color }}>{formatPct(ch, t)} · {t.prices.week}</Txt>
                    </View>
                  </View>
                }
              />
            </MView>
          );
        })}
      </View>
      {status !== 'live' && (
        <Txt align="center" className="mt-6 text-xs text-sand-400">{status === 'error' ? t.common.apiError : t.common.demoBanner}</Txt>
      )}
    </Screen>
  );
}
