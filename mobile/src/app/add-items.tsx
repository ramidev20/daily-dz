import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, PRODUCTS } from '../data/catalog';
import { usePriceOf } from '../data/prices';
import type { Category } from '../data/types';
import { useT } from '../i18n';
import { totalsOf } from '../lib/calc';
import { formatQty, unitLabel } from '../lib/format';
import { useMoney } from '../lib/money';
import { productSearchText } from '../i18n';
import { useApp } from '../store/app';
import { Button, Chip, Field, Stepper } from '../ui/kit';
import { MView } from '../ui/motion';
import { ProductRow } from '../ui/ProductRow';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';
import { FadeIn } from 'react-native-reanimated';

export default function AddItemsScreen() {
  const { t, row, rtl } = useT();
  const insets = useSafeAreaInsets();
  const market = useApp((s) => s.settings.market);
  const basket = useApp((s) => s.basket);
  const changeQty = useApp((s) => s.changeQty);
  const priceOf = usePriceOf();
  const money = useMoney();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (!s || productSearchText(p).includes(s)));
  }, [q, cat]);
  const total = totalsOf(basket, market, priceOf).cost;

  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={t.basket.addProducts} />
      <View className="px-5">
        <Column>
          <Field value={q} onChangeText={setQ} placeholder={t.prices.searchPh} icon="magnify" autoCorrect={false} />
        </Column>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3 grow-0"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8, flexDirection: rtl ? 'row-reverse' : 'row' }}>
          {CATEGORIES.map((c) => <Chip key={c.id} label={t.categories[c.id]} icon={c.icon} active={cat === c.id} onPress={() => setCat(c.id)} />)}
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 10, width: '100%', maxWidth: 680, alignSelf: 'center' }}
        renderItem={({ item: p }) => {
          const qty = basket[p.id] ?? 0;
          const quote = priceOf(p.id, market).quote;
          return (
            <ProductRow
              product={p}
              sub={`${quote ? money.fmt(quote.dzd) : '—'} / ${unitLabel(p.unit, t)}`}
              badges={qty > 0 ? (
                <MView entering={FadeIn}><Txt weight="bold" className="text-xs text-brand-700">{formatQty(qty, p.unit, t)}</Txt></MView>
              ) : undefined}
              trailing={<Stepper canMinus={qty > 0} onMinus={() => changeQty(p.id, -p.step)} onPlus={() => changeQty(p.id, p.step)} />}
            />
          );
        }}
      />
      <View className="absolute bottom-0 left-0 right-0 border-t border-sand-200 bg-white px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 14) }}>
        <Column>
          <View className={`${row} items-center gap-3`}>
            <View className="flex-1">
              <Txt className="text-xs text-sand-500">{t.basket.spent}</Txt>
              <Txt weight="black" className="text-xl text-sand-900">{money.fmt(total)}</Txt>
            </View>
            <Button label={t.common.done} icon="check" onPress={() => router.back()} />
          </View>
        </Column>
      </View>
    </View>
  );
}
