import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeInDown } from 'react-native-reanimated';
import { CAT_COLORS, PRODUCT_BY_ID } from '../data/catalog';
import { marketQuote, usePrices } from '../data/prices';
import { useT } from '../i18n';
import { unitLabel } from '../lib/format';
import { parseAmount, useMoney } from '../lib/money';
import { useApp, useToast } from '../store/app';
import { Badge, Button, Card, Field, IconBubble } from '../ui/kit';
import { enter, haptic, MView } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

/** Set your own price for a product; it overrides the reference price everywhere in the app. */
export default function AdjustPrice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = PRODUCT_BY_ID[id ?? ''];
  const { t, row, name } = useT();
  const money = useMoney();
  const live = usePrices((s) => s.live);
  const mine = useApp((s) => (id ? s.myPrices[id] : undefined));
  const setMyPrice = useApp((s) => s.setMyPrice);
  const toast = useToast((s) => s.show);
  const [value, setValue] = useState(money.toInput(mine));

  if (!product) return <View className="flex-1 bg-white"><ModalHeader title={t.adjust.title} /></View>;
  const [bg, fg] = CAT_COLORS[product.cat];
  const unit = unitLabel(product.unit, t);
  const ref = marketQuote(product, live);
  const edited = parseAmount(value) > 0;

  const save = () => {
    const v = parseAmount(value);
    setMyPrice(product.id, v > 0 ? money.toBase(v) : null);
    haptic('success');
    toast(t.adjust.saved);
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-white">
      <ModalHeader title={t.adjust.title} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4 }} keyboardShouldPersistTaps="handled">
        <Column>
          <MView entering={FadeInDown.springify()} className={`${row} items-center gap-3`}>
            <IconBubble icon={product.icon} bg={bg} color={fg} size={52} />
            <View className="flex-1">
              <Txt weight="black" className="text-xl text-sand-900">{name(product)}</Txt>
              <Txt className="text-sm text-sand-600">{t.adjust.subtitle}</Txt>
            </View>
          </MView>

          <MView entering={enter(1)} className="mt-4">
            <Card className="gap-3">
              <View className={`${row} items-center justify-between`}>
                <Txt className="text-sm text-sand-600">{t.adjust.market}</Txt>
                <Txt weight="bold" className={`text-base ${edited ? 'text-sand-400 line-through' : 'text-sand-900'}`}>
                  {money.fmt(ref.dzd)} / {unit}
                </Txt>
              </View>
              <View className="h-px bg-sand-200" />
              <View className={`${row} items-center justify-between`}>
                <Txt weight="bold" className="text-sm text-sand-800">{t.adjust.mine}</Txt>
                {edited && <Badge label={t.prices.mine} tone="brand" icon="pencil" />}
              </View>
              <Field value={value} onChangeText={setValue} keyboardType="decimal-pad" autoFocus
                placeholder={money.toInput(ref.dzd)} icon="pencil-outline" suffix={`${money.symbol} ${t.adjust.perUnit(unit)}`} />
            </Card>
          </MView>

          <Button className="mt-5" label={t.common.save} icon="check" onPress={save} />
          {mine !== undefined && (
            <Button className="mt-3" variant="ghost" icon="restore" label={t.adjust.reset}
              onPress={() => { setMyPrice(product.id, null); haptic('medium'); toast(t.adjust.saved); router.back(); }} />
          )}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
