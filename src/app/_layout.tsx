import { type ReactNode } from 'react';
import { View } from 'react-native';
import { OWN_LAYOUT, SHEET, useLayout } from '../lib/layout';
import { enablePush, listenForTaps } from '../lib/push';
import { AlfaSlabOne_400Regular } from '@expo-google-fonts/alfa-slab-one';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { Righteous_400Regular } from '@expo-google-fonts/righteous';
import { Gabarito_600SemiBold, Gabarito_700Bold, Gabarito_800ExtraBold } from '@expo-google-fonts/gabarito';
import { Yellowtail_400Regular } from '@expo-google-fonts/yellowtail';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../lib/auth';
import { StoreProvider } from '../lib/store';
import { Launch } from '../ui/Launch';

SplashScreen.preventAutoHideAsync().catch(() => {});

// A quick double tap shouldn't open the same screen twice: the same destination within
// 700 ms of the last one is ignored. Different destinations always go through.
try {
  const push = router.push.bind(router); let last = '', at = 0;
  router.push = ((href: Parameters<typeof router.push>[0], o?: Parameters<typeof router.push>[1]) => {
    const key = JSON.stringify(href), now = Date.now();
    if (key === last && now - at < 700) return;
    last = key; at = now; return push(href, o);
  }) as typeof router.push;
} catch { /* if the router can't be wrapped, taps still work as before */ }

// Tapping a notification opens its screen. A phone that already allowed notifications is
// registered again for whoever signs in, so they go to the right account.
function Push() {
  const { session } = useAuth();
  useEffect(() => listenForTaps(), []);
  useEffect(() => { if (session?.email && true) enablePush(false); }, [session?.email]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
// iPad: forms and reading screens sit in a centered column. iPhone: unchanged.
function Sheet({ name, children }: { name: string; children: ReactNode }) {
  const { wide } = useLayout();
  if (!wide || OWN_LAYOUT.includes(name)) return <>{children}</>;
  return <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center' }}><View style={{ flex: 1, width: '100%', maxWidth: SHEET }}>{children}</View></View>;
}
export default function Root() {
  const [ok, err] = useFonts({ AlfaSlabOne_400Regular, Gabarito_600SemiBold, Gabarito_700Bold, Gabarito_800ExtraBold, Yellowtail_400Regular, BebasNeue_400Regular, Righteous_400Regular });
  useEffect(() => { if (ok || err) SplashScreen.hideAsync().catch(() => {}); }, [ok, err]);
  if (!ok && !err) return null;
  return <SafeAreaProvider><AuthProvider><StoreProvider>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }} screenLayout={({ route, children }) => <Sheet name={route.name}>{children}</Sheet>}>
      {/* No swipe-back on the payment screen: pulling the tape from the left edge would drag the whole screen. The Back button stays. */}
      <Stack.Screen name="pay" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
      <Stack.Screen name="booked" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="compare" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
      <Stack.Screen name="updates" options={{ presentation: 'modal' }} />
      <Stack.Screen name="service-area/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <Stack.Screen name="reviews/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="place" options={{ presentation: 'modal' }} />
      <Stack.Screen name="services" options={{ presentation: 'modal' }} />
      <Stack.Screen name="reset-password" options={{ presentation: 'modal' }} />
      <Stack.Screen name="change-password" options={{ presentation: 'modal' }} />
      <Stack.Screen name="edit-service-areas" options={{ presentation: 'modal', gestureEnabled: false }} />
      <Stack.Screen name="edit-services" options={{ presentation: 'modal', gestureEnabled: false }} />
      <Stack.Screen name="legal/[doc]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="account" options={{ presentation: 'modal' }} />
      <Stack.Screen name="archived" options={{ presentation: 'modal' }} />
      <Stack.Screen name="edit-items" options={{ presentation: 'modal', gestureEnabled: false }} />
      <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
      <Stack.Screen name="join" options={{ presentation: 'modal' }} />
      <Stack.Screen name="pro" options={{ animation: 'fade', gestureEnabled: false }} />
    </Stack><Launch /><Push /></StoreProvider></AuthProvider></SafeAreaProvider>;
}
