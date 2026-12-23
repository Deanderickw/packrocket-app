import { AlfaSlabOne_400Regular } from '@expo-google-fonts/alfa-slab-one';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { Righteous_400Regular } from '@expo-google-fonts/righteous';
import { Gabarito_600SemiBold, Gabarito_700Bold, Gabarito_800ExtraBold } from '@expo-google-fonts/gabarito';
import { Yellowtail_400Regular } from '@expo-google-fonts/yellowtail';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../lib/auth';
import { StoreProvider } from '../lib/store';
import { Launch } from '../ui/Launch';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [ok, err] = useFonts({ AlfaSlabOne_400Regular, Gabarito_600SemiBold, Gabarito_700Bold, Gabarito_800ExtraBold, Yellowtail_400Regular, BebasNeue_400Regular, Righteous_400Regular });
  useEffect(() => { if (ok || err) SplashScreen.hideAsync().catch(() => {}); }, [ok, err]);
  if (!ok && !err) return null;
  return <SafeAreaProvider><AuthProvider><StoreProvider>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }}>
      <Stack.Screen name="booked" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="compare" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
      <Stack.Screen name="updates" options={{ presentation: 'modal' }} />
      <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
      <Stack.Screen name="join" options={{ presentation: 'modal' }} />
      <Stack.Screen name="pro" options={{ animation: 'fade', gestureEnabled: false }} />
    </Stack><Launch /></StoreProvider></AuthProvider></SafeAreaProvider>;
}
