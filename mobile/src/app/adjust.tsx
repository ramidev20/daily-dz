import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeInDown } from 'react-native-reanimated';
import { CAT_COLORS, PRODUCT_BY_ID } from '../data/catalog';
import { marketQuote, usePrices } from '../data/prices';
import type { Market } from '../data/types';
import { useT } from '../i18n';
import { CURRENCY, formatDzd, unitLabel } from '../lib/format';
import { useApp, useToast } from '../store/app';
import { Badge, Button, Card, Field, Icon, IconBubble } from '../ui/kit';
import { enter, haptic, MView } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const MARKETS: Market[] = ['souk', 'supermarket'];
const num = (s: string) => Number(s.replace(',', '.').replace(/[^\d.]/g, '')) || 0;

/** Set your own price per market; it overrides market data everywhere in the app. */
export default function AdjustPrice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = PRODUCT_BY_ID[id ?? ''];
  const { t, row, locale, name } = useT();
  const live = usePrices((s) => s.live);
  const mine = useApp((s) => (id ? s.myPrices[id] : undefined));
  const setMyPrice = useApp((s) => s.setMyPrice);
  const clearMyPrices = useApp((s) => s.clearMyPrices);
  const toast = useToast((s) => s.show);
  const [values, setValues] = useState<Record<Market, string>>({
    souk: mine?.souk ? String(mine.souk) : '',
    supermarket: mine?.supermarket ? String(mine.supermarket) : '',
  });

  if (!product) return <View className="flex-1 bg-sand-100"><ModalHeader title={t.adjust.title} /></View>;
  const [bg, fg] = CAT_COLORS[product.cat];
  const unit = unitLabel(product.unit, locale);

  const save = () => {
    for (const m of MARKETS) setMyPrice(product.id, m, num(values[m]) || null);
    haptic('success');
    toast(t.adjust.saved);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={t.adjust.title} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4 }} keyboardShouldPersistTaps="handled">
        <Column>
          <MView entering={FadeInDown.springify()} className={`${row} items-center gap-3`}>
            <IconBubble icon={product.icon} bg={bg} color={fg} size={52} />
            <View className="flex-1">
              <Txt weight="black" className="text-xl text-sand-900">{name(product)}</Txt>
              <Txt className="text-sm text-sand-500">{t.adjust.subtitle}</Txt>
            </View>
          </MView>

          {MARKETS.map((m, i) => {
            const market = marketQuote(product, m, live);
            const edited = num(values[m]) > 0;
            return (
              <MView key={m} entering={enter(i + 1)} className="mt-4">
                <Card className="gap-3">
                  <View className={`${row} items-center justify-between`}>
                    <View className={`${row} items-center gap-2`}>
                      <Icon name={m === 'souk' ? 'storefront-outline' : 'cart-outline'} size={20} color="#57534A" />
                      <Txt weight="bold" className="text-base text-sand-900">{t.markets[m]}</Txt>
                    </View>
                    {edited && <Badge label={t.prices.mine} tone="brand" icon="pencil" />}
                  </View>
                  <View className={`${row} items-center justify-between`}>
                    <Txt className="text-sm text-sand-500">{t.adjust.market}</Txt>
                    <Txt weight="semibold" className={`text-sm ${edited ? 'text-sand-400 line-through' : 'text-sand-800'}`}>
                      {market ? `${formatDzd(market.dzd, locale)} / ${unit}` : t.product.notSold}
                    </Txt>
                  </View>
                  <View>
                    <Txt weight="bold" className="mb-1.5 text-sm text-sand-700">
                      {t.adjust.mine} ({CURRENCY[locale]} {t.adjust.perUnit(unit)})
                    </Txt>
                    <Field value={values[m]} onChangeText={(v) => setValues((s) => ({ ...s, [m]: v }))} keyboardType="decimal-pad"
                      placeholder={market ? String(Math.round(market.dzd)) : t.adjust.placeholder} icon="pencil-outline" />
                  </View>
                </Card>
              </MView>
            );
          })}

          <Button className="mt-6" label={t.common.save} icon="check" onPress={save} />
          {mine && (
            <Button className="mt-3" variant="ghost" icon="restore" label={t.adjust.reset}
              onPress={() => { clearMyPrices(product.id); haptic('medium'); toast(t.adjust.saved); router.back(); }} />
          )}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
