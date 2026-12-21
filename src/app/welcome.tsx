import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Image, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { Btn, H, LoadedTruck, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function Welcome() {
  const { top, bottom } = useSafeAreaInsets(), { width } = useWindowDimensions(), { setWelcomed, tryMover } = useAuth(), { setDemo } = useStore();
  const moving = (demo: boolean) => { setDemo(demo); setWelcomed(); router.replace('/'); };
  return <View style={{ flex: 1, backgroundColor: C.green }}><StatusBar style="light" />
    <View style={{ paddingTop: top + 28, paddingHorizontal: 24 }}><Image source={require('../../assets/logo.png')} accessibilityLabel="PackRocket" style={{ width: 150, height: 38 }} resizeMode="contain" />
      <H size={44} color="#fff" style={{ marginTop: 26 }}>Find your movers, then pack the truck</H></View>
    <View style={{ flex: 1, justifyContent: 'flex-end' }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, backgroundColor: C.night }} /><View style={{ marginBottom: 8 }}><LoadedTruck items={{ bed: 1, dresser: 1, box: 12, sofa: 1, desk: 1, bike: 1, plant: 1 }} w={width + 4} /></View></View>
    <View style={{ backgroundColor: C.night, padding: 20, paddingBottom: Math.max(24, bottom + 8), gap: 10 }}>
      <Btn kind="white" title="I'm moving" onPress={() => moving(false)} />
      <Btn kind="night" title="I'm a mover" onPress={() => router.push({ pathname: '/auth', params: { role: 'mover' } })} />
      <View style={{ flexDirection: 'row' }}><Pressable accessibilityRole="button" onPress={() => moving(true)} style={{ flex: 1, height: 44, justifyContent: 'center' }}><T size={15} bold color="#C9DBD0" style={{ textAlign: 'center' }}>Sample: I'm moving</T></Pressable><Pressable accessibilityRole="button" onPress={async () => { await tryMover(); router.replace('/pro'); }} style={{ flex: 1, height: 44, justifyContent: 'center' }}><T size={15} bold color="#C9DBD0" style={{ textAlign: 'center' }}>Sample: I'm a mover</T></Pressable></View>
    </View></View>;
}
