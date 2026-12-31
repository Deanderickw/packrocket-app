import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { api, truckFor, useLive } from '../lib/live';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { longDate } from '../lib/load';
import { useStore } from '../lib/store';
import { Btn, H, T, Truck } from '../ui/kit';
import { C } from '../ui/theme';
import { column, READ, useLayout } from '../lib/layout';

export default function Booked() {
  const { lead } = useLocalSearchParams<{ lead?: string }>(), live = useLive(api.requests, 60000, !!lead, 'requests'), r = live.data?.find((x) => x.id === lead);
  const { move, mover } = useStore(), m = r ? { ...truckFor(r), name: r.moverName } : lead ? undefined : mover(move.moverId), date = r ? r.moveDate : move.date, win = r ? r.offer?.window || r.preferredTime : move.window, { top, bottom } = useSafeAreaInsets(), { width } = useWindowDimensions(), { wide } = useLayout(), tw = wide ? Math.min(640, width * 0.6) : width, paint = useRef(new Animated.Value(0)).current;
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then((r) => r ? paint.setValue(1) : Animated.timing(paint, { toValue: 1, duration: 1100, delay: 450, useNativeDriver: false }).start()); }, [paint]);
  if (!m) return null;
  const blank = { ...m, color: '#FFFFFF', line1: '', line2: '' };
  return <View style={{ flex: 1, backgroundColor: C.green }}><StatusBar style="light" /><View style={[{ flex: 1, paddingTop: top + 44, paddingHorizontal: 24 }, wide ? column(READ) : null]}><H size={52} color="#fff">It's their truck now</H><T size={18} color={C.onGreen} style={{ marginTop: 14 }}>{m.name} will be at your door on {longDate(date)}{win ? `, ${win}` : ''}.</T></View>
    <View><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, backgroundColor: C.night }} /><View style={{ marginBottom: 4, width: tw, alignSelf: 'center' }}><Truck m={blank} w={tw} /><Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden', width: paint.interpolate({ inputRange: [0, 1], outputRange: [0, tw] }) }}><View style={{ width }}><Truck m={m} w={tw} /></View></Animated.View></View></View>
    <View style={{ backgroundColor: C.night, padding: 20, paddingBottom: Math.max(24, bottom + 8), gap: 10, alignItems: wide ? 'center' : undefined }}><View style={[{ gap: 10 }, wide ? column(480) : null]}><Btn kind="white" title="Say hi to the crew" onPress={() => router.replace(lead ? { pathname: '/thread', params: { lead } } : '/thread')} /><Btn kind="night" title="See the move plan" onPress={() => { if (lead) router.replace(`/request/${lead}`); else router.dismissTo('/moves'); }} /></View></View></View>;
}
