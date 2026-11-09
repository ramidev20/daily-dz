import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { WILAYAS } from '../data/catalog';
import { useT } from '../i18n';
import { useApp } from '../store/app';
import { useTheme } from '../theme';
import { Field, Icon } from '../ui/kit';
import { haptic, PressScale } from '../ui/motion';
import { Column, ModalHeader } from '../ui/Screen';
import { Txt } from '../ui/Txt';

export default function WilayaScreen() {
  const { t, row, rtl } = useT();
  const current = useApp((s) => s.settings.wilaya);
  const setSettings = useApp((s) => s.setSettings);
  const c = useTheme();
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const list = WILAYAS.filter((w) => !s || `${w.fr} ${w.ar} ${w.code}`.toLowerCase().includes(s)).sort((a, b) => a.code - b.code);

  return (
    <View className="flex-1 bg-sand-100">
      <ModalHeader title={t.wilaya.title} />
      <View className="px-5"><Column><Field value={q} onChangeText={setQ} placeholder={t.wilaya.searchPh} icon="magnify" autoCorrect={false} /></Column></View>
      <FlatList
        data={list}
        keyExtractor={(w) => String(w.code)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 8, width: '100%', maxWidth: 680, alignSelf: 'center' }}
        renderItem={({ item: w }) => {
          const active = w.code === current;
          return (
            <PressScale onPress={() => { setSettings({ wilaya: w.code }); haptic('select'); router.back(); }} feedback={false} scaleTo={0.98}
              className={`${row} items-center gap-3 rounded-2xl border-2 bg-white p-3.5 ${active ? 'border-brand-600' : 'border-transparent'}`}>
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-sand-100">
                <Txt weight="black" className="text-sm text-sand-600">{String(w.code).padStart(2, '0')}</Txt>
              </View>
              <View className="flex-1">
                <Txt weight="bold" className="text-[15px] text-sand-900">{rtl ? w.ar : w.fr}</Txt>
                <Txt className="text-xs text-sand-500">{rtl ? w.fr : w.ar}</Txt>
              </View>
              {w.climate === 'sahara' && <Icon name="weather-sunny" size={18} color="#F59E0B" />}
              {active && <Icon name="check-circle" size={22} color={c[600]} />}
            </PressScale>
          );
        }}
      />
    </View>
  );
}
