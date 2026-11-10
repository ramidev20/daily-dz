import { router } from 'expo-router';
import { useT } from '../i18n';
import { useApp } from '../store/app';
import { PressScale } from './motion';
import { Txt } from './Txt';

/** Avatar in tab headers: opens Profile & settings (no longer a tab). */
export function ProfileButton({ size = 44 }: { size?: number }) {
  const { t } = useT();
  const name = useApp((s) => s.profile.name);
  return (
    <PressScale onPress={() => router.push('/profile')} scaleTo={0.88} accessibilityLabel={t.profile.title}
      className="items-center justify-center rounded-full bg-brand-800" style={{ width: size, height: size }}>
      <Txt weight="black" className="text-lg text-white">{(name || '·').slice(0, 1).toUpperCase()}</Txt>
    </PressScale>
  );
}
