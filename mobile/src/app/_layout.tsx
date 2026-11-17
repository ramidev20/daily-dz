import '../../global.css';
import {
  Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold, useFonts,
} from '@expo-google-fonts/cairo';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { usePrices } from '../data/prices';
import { useHydrated } from '../store/app';
import { ThemeRoot } from '../theme';
import { Toast } from '../ui/Toast';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });
  const hydrated = useHydrated();
  const loadPrices = usePrices((s) => s.load);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => { loadPrices(); }, [loadPrices]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeRoot>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="bills" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="quran" />
          <Stack.Screen name="recipes" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
          {['report', 'add-items', 'routine', 'adjust', 'bill', 'expense', 'budget-settings', 'currency', 'language'].map((name) => (
            <Stack.Screen key={name} name={name} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          ))}
        </Stack>
        <Toast />
      </ThemeRoot>
    </SafeAreaProvider>
  );
}
