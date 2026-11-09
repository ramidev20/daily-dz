import type { ReactNode } from 'react';
import { View } from 'react-native';
import { CAT_COLORS } from '../data/catalog';
import type { Product } from '../data/types';
import { useT } from '../i18n';
import { IconBubble, SHADOW } from './kit';
import { PressScale } from './motion';
import { Txt } from './Txt';

export function ProductRow({ product, sub, trailing, onPress, onLongPress, badges }: {
  product: Product; sub?: string; trailing?: ReactNode; onPress?: () => void; onLongPress?: () => void; badges?: ReactNode;
}) {
  const { row, name } = useT();
  const [bg, fg] = CAT_COLORS[product.cat];
  const body = (
    <>
      <IconBubble icon={product.icon} bg={bg} color={fg} size={46} />
      <View className="flex-1 gap-0.5">
        <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{name(product)}</Txt>
        {sub && <Txt numberOfLines={1} className="text-xs text-sand-500">{sub}</Txt>}
        {badges}
      </View>
      {trailing}
    </>
  );
  const cls = `${row} items-center gap-3 rounded-3xl bg-white p-3`;
  return onPress ? (
    <PressScale onPress={onPress} onLongPress={onLongPress} delayLongPress={350} scaleTo={0.98} feedback={false} className={cls} style={SHADOW}>{body}</PressScale>
  ) : (
    <View className={cls} style={SHADOW}>{body}</View>
  );
}
