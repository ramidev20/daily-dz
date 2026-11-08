import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useApp } from '../../store/app';
import { TabBar } from '../../ui/TabBar';

export default function TabsLayout() {
  const onboarded = useApp((s) => s.settings.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: '#F5F5F0' } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="prices" />
      <Tabs.Screen name="basket" />
      <Tabs.Screen name="nutrition" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
