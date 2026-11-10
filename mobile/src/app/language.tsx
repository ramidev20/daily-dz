import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { LANGUAGES, useT } from '../i18n';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Icon, SHADOW } from '../ui/kit';
import { enter, haptic, MView, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

export default function LanguageScreen() {
  const { t, row } = useT();
  const c = useTheme();
  const current = useApp((s) => s.settings.locale);
  const setSettings = useApp((s) => s.setSettings);
  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={t.language.title} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 40 }}>
        <Column>
          <Txt className="mb-3 text-sm text-sand-500">{t.language.hint}</Txt>
          <View className="gap-2">
            {LANGUAGES.map((l, i) => {
              const active = l.id === current;
              return (
                <MView key={l.id} entering={enter(i)}>
                  <PressScale onPress={() => { setSettings({ locale: l.id }); haptic('select'); router.back(); }} feedback={false} scaleTo={0.98}
                    className={`${row} items-center gap-3 rounded-2xl border-2 bg-white p-4`}
                    style={[SHADOW, { borderColor: active ? c[600] : 'transparent' }]}>
                    <Txt className="text-2xl">{l.flag}</Txt>
                    {/* Endonym: rendered with the system font so every script displays correctly */}
                    <Txt weight="bold" className="flex-1 text-base text-sand-900" style={{ fontFamily: undefined, fontWeight: '700' }}>{l.name}</Txt>
                    {active && <Icon name="check-circle" size={22} color={c[600]} />}
                  </PressScale>
                </MView>
              );
            })}
          </View>
        </Column>
      </ScrollView>
    </View>
  );
}
