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
import { useApp, useHydrated } from '../store/app';
import { Toast } from '../ui/Toast';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });
  const hydrated = useHydrated();
  const wilaya = useApp((s) => s.settings.wilaya);
  const loadPrices = usePrices((s) => s.load);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => { loadPrices(wilaya); }, [wilaya, loadPrices]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F5F5F0' }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="report" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="add-items" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="routine" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="wilaya" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
      <Toast />
    </SafeAreaProvider>
  );
}
