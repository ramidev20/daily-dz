import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeIn, FadeInDown } from 'react-native-reanimated';
import { CAT_COLORS, PRODUCT_BY_ID } from '../data/catalog';
import { usePriceOf } from '../data/prices';
import type { Market } from '../data/types';
import { useT } from '../i18n';
import { unitLabel } from '../lib/format';
import { parseAmount, useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { useTheme } from '../theme';
import { Badge, Button, Card, Field, Icon, IconBubble } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { Txt } from '../ui/Txt';

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = PRODUCT_BY_ID[id ?? ''];
  const { t, row, name } = useT();
  const money = useMoney();
  const defaultMarket = useApp((s) => s.settings.market);
  const reports = useApp((s) => s.reports);
  const addReport = useApp((s) => s.addReport);
  const setMyPrice = useApp((s) => s.setMyPrice);
  const [useAsMine, setUseAsMine] = useState(true);
  const c = useTheme();
  const toast = useToast((s) => s.show);
  const priceOf = usePriceOf();
  const [market, setMarket] = useState<Market>(defaultMarket);
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('1');

  if (!product) return <View className="flex-1 bg-sand-100"><ModalHeader title={t.report.title} /></View>;

  // typed in the display currency → stored in base
  const p = money.toBase(parseAmount(price));
  const q = parseAmount(qty);
  const unitPrice = p && q ? p / q : 0;
  const ref = priceOf(product.id, market).quote?.dzd;
  const far = !!(unitPrice && ref && (unitPrice > ref * 3 || unitPrice < ref / 3));
  const mine = reports.filter((r) => r.productId === product.id).slice(0, 5);
  const [bg, fg] = CAT_COLORS[product.cat];
  const unit = unitLabel(product.unit, t);

  const submit = () => {
    addReport({ productId: product.id, market, priceDzd: p, quantity: q });
    if (useAsMine) setMyPrice(product.id, market, p / q);
    haptic('success');
    toast(t.report.thanks);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={t.report.title} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4 }} keyboardShouldPersistTaps="handled">
        <Column>
          <MView entering={FadeInDown.springify()} className={`${row} items-center gap-3`}>
            <IconBubble icon={product.icon} bg={bg} color={fg} size={52} />
            <View className="flex-1">
              <Txt weight="black" className="text-xl text-sand-900">{name(product)}</Txt>
              <Txt className="text-sm text-sand-500">{t.report.subtitle}</Txt>
            </View>
          </MView>

          <Txt weight="bold" className="mb-2 mt-6 text-sm text-sand-700">{t.report.market}</Txt>
          <Segmented value={market} onChange={setMarket}
            options={[{ value: 'souk', label: t.markets.souk, icon: 'storefront-outline' }, { value: 'supermarket', label: t.markets.supermarket, icon: 'cart-outline' }]} />

          <View className={`${row} mt-5 gap-3`}>
            <View className="flex-[3]">
              <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.report.price} ({money.symbol})</Txt>
              <Field value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder={ref ? money.toInput(ref) : '0'} icon="cash" autoFocus />
            </View>
            <View className="flex-[2]">
              <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.report.quantity} ({unit})</Txt>
              <Field value={qty} onChangeText={setQty} keyboardType="decimal-pad" />
            </View>
          </View>

          {unitPrice > 0 && (
            <MView entering={FadeIn} className="mt-4">
              <Card className="gap-2">
                <Txt weight="bold" className="text-base text-sand-900">{t.report.unitPrice(money.fmt(unitPrice), unit)}</Txt>
                {far && <Badge label={t.report.warnFar} tone="amber" icon="alert-outline" />}
              </Card>
            </MView>
          )}

          <PressScale onPress={() => setUseAsMine(!useAsMine)} feedback="select" scaleTo={0.98} accessibilityRole="checkbox"
            accessibilityState={{ checked: useAsMine }} className={`${row} mt-5 items-center gap-3 rounded-2xl bg-white p-3.5`}>
            <Icon name={useAsMine ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={useAsMine ? c[700] : '#A8A397'} />
            <Txt weight="semibold" className="flex-1 text-sm text-sand-800">{t.report.useAsMine}</Txt>
          </PressScale>

          <Button className="mt-6" label={t.report.submit} icon="send" onPress={submit} disabled={!p || !q} />

          {mine.length > 0 && (
            <View className="mt-8">
              <Txt weight="bold" className="mb-2 text-sm text-sand-700">{t.report.yours}</Txt>
              {mine.map((r) => (
                <View key={r.id} className={`${row} justify-between border-b border-sand-200 py-2`}>
                  <Txt className="text-sm text-sand-600">{t.markets[r.market]} · {new Date(r.at).toLocaleDateString()}</Txt>
                  <Txt weight="bold" className="text-sm text-sand-900">{money.fmt(r.priceDzd / r.quantity)} / {unit}</Txt>
                </View>
              ))}
            </View>
          )}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
