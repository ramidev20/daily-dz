import { useEffect } from 'react';
import { View } from 'react-native';
import { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '../i18n';
import { useToast } from '../store/app';
import { Icon } from './kit';
import { MView } from './motion';
import { Txt } from './Txt';

export function Toast() {
  const { message, icon, key, hide } = useToast();
  const insets = useSafeAreaInsets();
  const { row } = useT();
  useEffect(() => {
    if (!message) return;
    const tm = setTimeout(hide, 2300);
    return () => clearTimeout(tm);
  }, [message, key, hide]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, alignItems: 'center' }}>
      {message && (
        <MView key={key} entering={FadeInUp.springify().damping(16)} exiting={FadeOutUp.duration(200)}
          className={`${row} items-center gap-2.5 rounded-2xl bg-sand-900 px-4 py-3`}
          style={{ maxWidth: 480, boxShadow: '0px 10px 30px rgba(0,0,0,0.25)' }}>
          <View className="h-6 w-6 items-center justify-center rounded-full bg-brand-500">
            <Icon name={icon === 'check' ? 'check' : 'information-variant'} size={16} color="#FFFFFF" />
          </View>
          <Txt weight="semibold" className="shrink text-sm text-white">{message}</Txt>
        </MView>
      )}
    </View>
  );
}
