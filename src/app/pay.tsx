import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Linking, PanResponder, ScrollView, useWindowDimensions, View } from 'react-native';
import { money } from '../lib/load';
import { api, useLive } from '../lib/live';
import { ErrorLine } from '../ui/form';
import { back, Btn, Empty, H, Icon, T, tap, Top } from '../ui/kit';
import { C, F } from '../ui/theme';

const FEE = '$1.49', ROLL = 84;
export default function Pay() {
  const { lead } = useLocalSearchParams<{ lead?: string }>(), live = useLive(api.requests, 60000, !!lead), r = live.data?.find((x) => x.id === lead), [err, setErr] = useState('');
  const m = r ? { name: r.moverName } : undefined, { width } = useWindowDimensions(), max = width - 40 - ROLL, [sealed, setSealed] = useState(false), [linked, setLinked] = useState(false), x = useRef(new Animated.Value(0)).current, done = useRef(false);
  const seal = useRef(() => {});
  seal.current = () => {
    if (done.current) return; done.current = true; setSealed(true); tap(); Animated.timing(x, { toValue: max, duration: 180, useNativeDriver: false }).start();
    if (lead) {
      // Pay the fee on Stripe's page. Chat and calling open only when PackRocket's server has checked
      // with Stripe that it's paid. Closing the page keeps the request and offer just as they were.
      // Paying connects you with the mover; it doesn't hire them or hold the date.
      const undo = (msg: string) => { done.current = false; setSealed(false); setErr(msg); Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(); };
      const connected = () => { setLinked(true); live.reload(); };
      (async () => {
        const c = await api.checkout(lead);
        if (c.connected) return connected();
        if (!c.url) throw new Error("We couldn't open the payment page. Please try again.");
        await WebBrowser.openAuthSessionAsync(c.url, 'packrocket://');
        for (let i = 0; i < 6; i++) {
          const v = await api.confirmPayment(lead).catch(() => null);
          if (v?.connected) return connected();
          if (v && !v.paid && i >= 1) break;
          await new Promise((r) => setTimeout(r, 1500));
        }
        undo('Not connected yet. Your request and offer are saved. Pull the tape again to pay.');
      })().catch((e) => undo(e.message));
      return;
    }
    // Paying always starts from a real request's offer.
    done.current = false; setSealed(false); setErr('Open this from your request to pay.'); Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
  };
  // The tape claims the touch the moment a finger lands on it, and keeps it: the screen can't scroll
  // or swipe back while it's held. Letting go (or the system cancelling the touch) springs it back.
  const pan = useMemo(() => {
    const back = () => { if (!done.current) Animated.spring(x, { toValue: 0, useNativeDriver: false, stiffness: 260, damping: 24 }).start(); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true, onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true, onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false, onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => x.stopAnimation(),
      onPanResponderMove: (_, g) => { if (!done.current) x.setValue(Math.max(0, Math.min(max, g.dx))); },
      onPanResponderRelease: (_, g) => { if (g.dx > max * 0.78) seal.current(); else back(); },
      onPanResponderTerminate: back,
    });
  }, [max, x]);
  const offer = r?.offer;
  // The paywall shows once. Already connected: straight to the chat. Just paid: a beat to see "You're connected!", then the chat.
  const wasConnected = useRef<boolean | null>(null);
  if (wasConnected.current === null && r) wasConnected.current = !!r.connected;
  useEffect(() => {
    if (!lead) return;
    if (wasConnected.current && !linked) { router.replace({ pathname: '/thread', params: { lead } }); return; }
    if (!linked) return;
    const t = setTimeout(() => router.replace({ pathname: '/thread', params: { lead } }), 1300);
    return () => clearTimeout(t);
  }, [lead, linked, r?.id]);
  if (lead && !live.data) return null;
  if (!m || !offer) return sealed ? null : <Empty title="Nothing to pay yet" text={`You can connect once ${m?.name ?? 'the mover'} sends their price.`} action="Go back" onPress={back} />;
  const done2 = linked || !!r?.connected;
  if (done2) done.current = true;
  const Bill = ({ who, why, n, on }: { who: string; why: string; n: string; on?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 18, backgroundColor: '#fff', borderWidth: on ? 2 : 1, borderColor: on ? C.green : '#D6D6D6' }}><View style={{ flex: 1 }}><T bold>{who}</T><T size={15} color={C.mut}>{why}</T></View><H size={34}>{n}</H></View>;
  return <View style={{ flex: 1, backgroundColor: '#fff' }}><Top /><ScrollView scrollEnabled={done2} contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 10 }}><H size={32} style={{ marginBottom: 12 }}>Two payments, no surprises</H>
    <Bill on who="Now, to PackRocket" why="Opens chat and connects you directly with your mover." n={FEE} /><Bill who={`Move day, to ${m.name}`} why={offer.pricing === 'hourly' ? `Estimate. Final bill is hours worked at ${money(offer.rate ?? 0)} an hour` : 'Fixed, agreed up front'} n={money(offer.total)} />
    <H style={{ textAlign: 'center', marginTop: 34 }}>{done2 ? "You're connected!" : sealed ? 'Opening secure payment…' : 'Ready to connect?'}</H>
    {!done2 && !sealed && <T size={15} color={C.mut} style={{ textAlign: 'center' }}>Pull the tape across to pay {FEE}</T>}
    <View style={{ height: 150, marginTop: 8, borderRadius: 10, backgroundColor: C.kraft, overflow: 'hidden' }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, backgroundColor: '#B98850', opacity: 0.5 }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 74, height: 3, backgroundColor: '#8A6238' }} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 46, height: 58, width: done2 ? max + ROLL / 2 : Animated.add(x, ROLL / 2), backgroundColor: C.green, overflow: 'hidden', justifyContent: 'center' }}><H size={24} color="#fff" numberOfLines={1} style={{ fontFamily: F.h8, width: 320, marginLeft: 18 }}>PackRocket PackRocket</H></Animated.View>
      <Animated.View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel={`Pull to pay ${FEE} and connect with ${m.name}`} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => seal.current()} style={{ position: 'absolute', left: done2 ? max : x, top: 33, width: ROLL, height: ROLL, borderRadius: ROLL, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 52, height: 52, borderRadius: 52, backgroundColor: '#F0DDB8', alignItems: 'center', justifyContent: 'center' }}><Icon name="chevs" size={26} color="#6B4423" /></View></Animated.View></View>
    <ErrorLine text={err} />
    {done2 ? <View style={{ gap: 10, marginTop: 6 }}><Btn title={`Message ${m.name}`} onPress={() => router.replace({ pathname: '/thread', params: { lead } })} />{!!r?.moverPhone && <Btn kind="soft" title={`Call ${m.name}`} onPress={() => Linking.openURL(`tel:${r.moverPhone}`)} />}<T size={14} color={C.mut} style={{ textAlign: 'center' }}>Want them for the job? Hire {m.name} from your request. You'll pay them directly.</T></View>
      : <T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 4 }}>Hiring your mover is a separate, free step.</T>}</ScrollView></View>;
}
