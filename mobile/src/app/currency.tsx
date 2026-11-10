import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';
import { BASE_CURRENCY, CURRENCIES, defaultBasePerUnit, type Currency, type CurrencyGroup } from '../data/currencies';
import { useT } from '../i18n';
import { makeMoney, parseAmount, useMoney } from '../lib/money';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Card, Field, Icon, SectionTitle, SHADOW } from '../ui/kit';
import { haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

const GROUPS: CurrencyGroup[] = ['dinar', 'dollar', 'other'];

/** Currency name in the UI language: our fr/ar/en names, else the platform's (Intl), else English. */
function currencyName(cur: Currency, locale: string) {
  if (locale === 'fr' || locale === 'ar' || locale === 'en') return cur.name[locale];
  try {
    const Dn = (Intl as unknown as { DisplayNames?: new (l: string[], o: { type: string }) => { of: (c: string) => string | undefined } }).DisplayNames;
    const n = Dn ? new Dn([locale], { type: 'currency' }).of(cur.code) : undefined;
    if (n && n !== cur.code) return n;
  } catch { /* unsupported runtime */ }
  return cur.name.en;
}

export default function CurrencyScreen() {
  const { t, row, locale } = useT();
  const c = useTheme();
  const money = useMoney();
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const [q, setQ] = useState('');
  const [rate, setRate] = useState('');
  const isBase = settings.currency === BASE_CURRENCY;
  const base = makeMoney(BASE_CURRENCY, null, locale);

  useEffect(() => { setRate(String(Number(money.basePerUnit.toFixed(4)))); }, [money.basePerUnit]);

  const s = q.trim().toLowerCase();
  const list = CURRENCIES.filter((cur) => !s || `${cur.code} ${cur.symbol} ${cur.name.en} ${cur.name.fr} ${cur.name.ar} ${currencyName(cur, locale)}`.toLowerCase().includes(s));

  const pick = (code: string) => {
    setSettings({ currency: code, rateOverride: null });
    haptic('select');
  };
  const commitRate = (text: string) => {
    setRate(text);
    const v = parseAmount(text);
    if (v > 0) setSettings({ rateOverride: v });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-sand-100">
      <ModalHeader title={t.currency.title} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Column>
          {/* Selected + exchange rate */}
          <Card className="gap-3">
            <View className={`${row} items-center gap-3`}>
              <Txt className="text-3xl">{money.currency.flag}</Txt>
              <View className="flex-1">
                <Txt weight="black" className="text-lg text-sand-900">{currencyName(money.currency, locale)}</Txt>
                <Txt className="text-sm text-sand-500">{money.currency.code} · {money.symbol} · {money.fmtDisplay(1234.5)}</Txt>
              </View>
            </View>
            {!isBase && (
              <MView entering={FadeIn} className="gap-2">
                <Txt weight="bold" className="text-sm text-sand-700">{t.currency.rate}</Txt>
                <View className={`${row} items-center gap-2`}>
                  <Txt weight="semibold" className="text-sm text-sand-600">{t.currency.rateLine(money.currency.code, '')}</Txt>
                  <View className="flex-1">
                    <Field value={rate} onChangeText={commitRate} keyboardType="decimal-pad" suffix={base.symbol} style={{ paddingVertical: 8 }} />
                  </View>
                </View>
                <Txt className="text-xs text-sand-500">{t.currency.rateHint}</Txt>
                {settings.rateOverride !== null && (
                  <PressScale onPress={() => setSettings({ rateOverride: null })} feedback="select" className={`${row} items-center gap-1 self-start`}>
                    <Icon name="restore" size={16} color={c[700]} />
                    <Txt weight="semibold" className="text-xs text-brand-700">
                      {t.currency.resetRate} ({base.fmtDisplay(defaultBasePerUnit(money.currency.code), { decimals: 2 })})
                    </Txt>
                  </PressScale>
                )}
              </MView>
            )}
          </Card>

          <View className="mt-4"><Field value={q} onChangeText={setQ} placeholder={t.currency.search} icon="magnify" autoCorrect={false} /></View>

          {GROUPS.map((g) => {
            const items = list.filter((cur) => cur.group === g);
            if (!items.length) return null;
            return (
              <View key={g}>
                <SectionTitle title={t.currency.groups[g]} />
                <View className="gap-2">
                  {items.map((cur) => {
                    const active = cur.code === settings.currency;
                    const sym = locale === 'ar' && cur.symbolAr ? cur.symbolAr : cur.symbol;
                    return (
                      <PressScale key={cur.code} onPress={() => pick(cur.code)} feedback={false} scaleTo={0.98}
                        className={`${row} items-center gap-3 rounded-2xl border-2 bg-white p-3`}
                        style={[SHADOW, { borderColor: active ? c[600] : 'transparent' }]}>
                        <Txt className="text-2xl">{cur.flag}</Txt>
                        <View className="flex-1">
                          <Txt weight="bold" numberOfLines={1} className="text-[15px] text-sand-900">{currencyName(cur, locale)}</Txt>
                          <Txt className="text-xs text-sand-500">{cur.code}</Txt>
                        </View>
                        <View className="min-w-12 items-center rounded-xl bg-sand-100 px-2 py-1">
                          <Txt weight="black" className="text-sm text-sand-700">{sym}</Txt>
                        </View>
                        {active && <Icon name="check-circle" size={22} color={c[600]} />}
                      </PressScale>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </Column>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
