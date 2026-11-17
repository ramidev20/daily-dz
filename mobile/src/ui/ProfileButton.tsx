import { router } from 'expo-router';
import { useT } from '../i18n';
import { useApp } from '../store/app';
import { Icon } from './kit';
import { PressScale } from './motion';
import { Txt } from './Txt';

/** Avatar in tab headers: opens Profile & settings (no longer a tab). Person icon until a name is set. */
export function ProfileButton({ size = 44 }: { size?: number }) {
  const { t } = useT();
  const name = useApp((s) => s.profile.name.trim());
  return (
    <PressScale onPress={() => router.push('/profile')} scaleTo={0.88} accessibilityLabel={t.profile.title}
      className="items-center justify-center rounded-full bg-brand-800" style={{ width: size, height: size }}>
      {name
        ? <Txt weight="black" className="text-lg text-white">{name.slice(0, 1).toUpperCase()}</Txt>
        : <Icon name="account" size={size * 0.55} color="#FFFFFF" />}
    </PressScale>
  );
}
