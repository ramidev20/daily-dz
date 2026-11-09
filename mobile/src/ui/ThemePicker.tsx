import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { ZoomIn } from 'react-native-reanimated';
import { useT } from '../i18n';
import { useApp } from '../store/app';
import { THEME_IDS, THEMES } from '../theme';
import { Icon } from './kit';
import { haptic, MView, PressScale } from './motion';
import { Txt } from './Txt';

/** Swatches for the app colour theme; switching is instant (CSS variables). */
export function ThemePicker() {
  const { rtl, row } = useT();
  const current = useApp((s) => s.settings.theme);
  const setSettings = useApp((s) => s.setSettings);
  return (
    <View className={`${row} justify-between`}>
      {THEME_IDS.map((id) => {
        const th = THEMES[id];
        const active = id === current;
        return (
          <PressScale key={id} onPress={() => { setSettings({ theme: id }); haptic('select'); }} scaleTo={0.88} feedback={false}
            accessibilityState={{ selected: active }} accessibilityLabel={rtl ? th.ar : th.fr} className="items-center gap-1.5">
            <View className="items-center justify-center rounded-full p-1"
              style={{ borderWidth: 2.5, borderColor: active ? th.scale[600] : 'transparent' }}>
              <LinearGradient colors={[th.scale[400], th.scale[700], th.scale[950]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
                {active && <MView entering={ZoomIn.springify()}><Icon name="check-bold" size={20} color="#FFFFFF" /></MView>}
              </LinearGradient>
            </View>
            <Txt weight={active ? 'bold' : 'medium'} align="center" className={`text-[11px] ${active ? 'text-sand-900' : 'text-sand-500'}`}>
              {rtl ? th.ar : th.fr}
            </Txt>
          </PressScale>
        );
      })}
    </View>
  );
}
