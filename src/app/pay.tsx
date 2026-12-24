import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, ScrollView, useWindowDimensions, View } from 'react-native';
import { money } from '../lib/load';
import { useStore } from '../lib/store';
import { api, useLive } from '../lib/live';
import { ErrorLine } from '../ui/form';
import { back, Empty, H, Icon, T, tap, Top } from '../ui/kit';
import { C, F } from '../ui/theme';

const FEE = '$1.49', ROLL = 84;
export default function Pay() {
  const { lead } = useLocalSearchParams<{ lead?: string }>(), live = useLive(api.requests, 60000, !!lead), r = live.data?.find((x) => x.id === lead), [err, setErr] = useState('');
  const { move, mover: findMover, book } = useStore(), m = lead ? (r ? { name: r.moverName } : undefined) : findMover(move.moverId), { width } = useWindowDimensions(), max = width - 40 - ROLL, [sealed, setSealed] = useState(false), x = useRef(new Animated.Value(0)).current, done = useRef(false);
  const seal = useRef(() => {});
  seal.current = () => {
    if (done.current) return; done.current = true; setSealed(true); tap(); Animated.timing(x, { toValue: max, duration: 180, useNativeDriver: false }).start();
    if (lead) {
      // Pay the fee on Stripe's page. The move is booked only when PackRocket's server has checked
      // with Stripe that it's paid. Closing the page keeps the request and offer just as they were.
      const undo = (msg: string) => { done.current = false; setSealed(false); setErr(msg); Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(); };
      const booked = () => { router.dismissTo('/'); router.push({ pathname: '/booked', params: { lead } }); };
      (async () => {
        const c = await api.checkout(lead);
        if (c.booked) return booked();
        if (!c.url) throw new Error("We couldn't open the payment page. Please try again.");
        await WebBrowser.openAuthSessionAsync(c.url, 'packrocket://');
        for (let i = 0; i < 6; i++) {
          const v = await api.confirmPayment(lead).catch(() => null);
          if (v?.booked) { live.reload(); return booked(); }
          if (v && !v.paid && i >= 1) break;
          await new Promise((r) => setTimeout(r, 1500));
        }
        undo('Not booked yet. Your request and offer are saved. Pull the tape again to pay.');
      })().catch((e) => undo(e.message));
      return;
    }
    setTimeout(() => { book(); router.dismissTo('/'); router.push('/booked'); }, 900);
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
  const offer = lead ? r?.offer : move.offer;
  if (lead && !live.data) return null;
  if (!m || !offer) return sealed ? null : <Empty title="Nothing to pay" text="Accept an offer first." action="Go back" onPress={back} />;
  const Bill = ({ who, why, n, on }: { who: string; why: string; n: string; on?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 18, backgroundColor: '#fff', borderWidth: on ? 2 : 1, borderColor: on ? C.green : '#CBD7D0' }}><View style={{ flex: 1 }}><T bold>{who}</T><T size={15} color={C.mut}>{why}</T></View><H size={34}>{n}</H></View>;
  return <View style={{ flex: 1, backgroundColor: '#fff' }}><Top /><ScrollView scrollEnabled={false} contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 10 }}><H size={32} style={{ marginBottom: 12 }}>Two payments, no surprises</H>
    <Bill on who="Now, booking fee" why="Confirms your mover and holds your date" n={FEE} /><Bill who={`Move day, to ${m.name}`} why={offer.pricing === 'hourly' ? `Estimate. Final bill is hours worked at ${money(offer.rate ?? 0)} an hour` : 'Fixed, agreed up front'} n={money(offer.total)} />
    <H style={{ textAlign: 'center', marginTop: 34 }}>{sealed ? (lead ? 'Opening secure payment…' : "Sealed. You're booked.") : `Pull the tape across to pay ${FEE}`}</H>
    <View style={{ height: 150, marginTop: 8, borderRadius: 10, backgroundColor: C.kraft, overflow: 'hidden' }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, backgroundColor: '#B98850', opacity: 0.5 }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 74, height: 3, backgroundColor: '#8A6238' }} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 46, height: 58, width: Animated.add(x, ROLL / 2), backgroundColor: C.green, overflow: 'hidden', justifyContent: 'center' }}><H size={24} color="#fff" numberOfLines={1} style={{ fontFamily: F.h8, width: 320, marginLeft: 18 }}>PackRocket PackRocket</H></Animated.View>
      <Animated.View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel={`Seal the box and pay ${FEE}`} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => seal.current()} style={{ position: 'absolute', left: x, top: 33, width: ROLL, height: ROLL, borderRadius: ROLL, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 52, height: 52, borderRadius: 52, backgroundColor: '#F0DDB8', alignItems: 'center', justifyContent: 'center' }}><Icon name="chevs" size={26} color="#6B4423" /></View></Animated.View></View>
    <ErrorLine text={err} />
    <T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 4 }}>{lead ? "You'll pay securely with Stripe. Your mover is booked once it goes through." : 'Sample mode. Nothing is charged.'}</T></ScrollView></View>;
}
