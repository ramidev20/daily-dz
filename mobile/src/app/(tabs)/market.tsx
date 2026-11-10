import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { BasketView } from '../../features/BasketView';
import { useMarketView, type MarketView } from '../../features/marketView';
import { PricesView } from '../../features/PricesView';
import { useT } from '../../i18n';
import { useApp } from '../../store/app';
import { MView } from '../../ui/motion';
import { Segmented } from '../../ui/Segmented';

/** Shopping tab: market prices and the basket, one segmented switch apart. `?view=basket` deep-links. */
export default function MarketScreen() {
  const { t } = useT();
  const params = useLocalSearchParams<{ view?: MarketView }>();
  const view = useMarketView((s) => s.view);
  const setView = useMarketView((s) => s.setView);
  const count = useApp((s) => Object.keys(s.basket).length);

  useEffect(() => {
    if (params.view === 'prices' || params.view === 'basket') setView(params.view);
  }, [params.view, setView]);

  const switcher = (
    <View className="mb-4">
      <Segmented value={view} onChange={setView}
        options={[
          { value: 'prices', label: t.tabs.prices, icon: 'tag-outline' },
          { value: 'basket', label: count ? `${t.tabs.basket} · ${count}` : t.tabs.basket, icon: 'basket-outline' },
        ]} />
    </View>
  );

  return (
    <MView key={view} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
      {view === 'prices' ? <PricesView switcher={switcher} /> : <BasketView switcher={switcher} />}
    </MView>
  );
}
