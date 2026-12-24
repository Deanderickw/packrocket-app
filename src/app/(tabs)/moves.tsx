import { router } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { daysUntil, longDate, measure, money, shortDate } from '../../lib/load';
import { useStore } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { api, more, useLive, truckFor, type Request } from '../../lib/live';
import { useState } from 'react';
import { confirmRemove, SwipeRow } from '../../ui/SwipeRow';
import { useTabSpace } from '../../ui/TabBar';
import { niceDate, StatusChip } from '../../ui/form';
import { Btn, H, Icon, LoadedTruck, Round, T, Truck, tap } from '../../ui/kit';
import { C } from '../../ui/theme';

const TASKS = [['book', 'Book your mover'], ['parking', 'Reserve a parking spot'], ['books', 'Pack books and off-season clothes'], ['dresser', 'Empty the dresser'], ['kettle', 'Charge your phone, find the kettle']];
const Row = ({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 62, borderBottomWidth: 1, borderColor: C.line }}><View style={{ flex: 1 }}><T bold>{title}</T><T size={14} color={C.mut}>{sub}</T></View><Icon name="chev" size={20} /></Pressable>;
const LiveRow = ({ r, onRemove }: { r: Request; onRemove?: () => void }) => <SwipeRow title={r.moverName} onPress={() => router.push(`/request/${r.id}`)} actions={onRemove ? [{ label: 'Remove', color: C.red, onPress: onRemove }] : []}><View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
  <View style={{ width: 104, height: 70, borderRadius: 14, backgroundColor: truckFor(r).tint, alignItems: 'center', justifyContent: 'center' }}><Truck m={truckFor(r)} w={94} /></View>
  <View style={{ flex: 1, gap: 3 }}><T bold numberOfLines={1}>{r.moverName}</T><T size={14} color={C.mut}>{niceDate(r.moveDate)}</T>{r.canReview ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="star" size={14} color="#E2A11B" /><T size={13} bold>Leave a review</T></View> : r.review ? <T size={13} color={C.mut}>You rated {r.review.rating} of 5</T> : <StatusChip status={r.status} />}</View><Icon name="chev" size={20} /></View></SwipeRow>;
function LiveMoves() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), { session } = useAuth(), live = useLive(api.requests, 15000, !!session, 'requests'), { data, error, loading } = live, [gone, setGone] = useState<string[]>([]), [err, setErr] = useState('');
  const rows = (data ?? []).filter((r) => !gone.includes(r.id)), today = new Date().toLocaleDateString('en-CA'), open = rows.filter((r) => ['sent', 'offered'].includes(r.status) || (r.status === 'booked' && r.moveDate >= today && !r.canReview)), done = rows.filter((r) => !open.includes(r)), rate = rows.find((r) => r.canReview);
  // Takes a finished or cancelled move off this list only. The booking record stays for support and disputes.
  const remove = (r: Request) => confirmRemove('Remove this move from your list?', `Your move with ${r.moverName} comes off your Moves. ${r.moverName} keeps their record, and PackRocket keeps the booking for support.`, async () => {
    setErr(''); setGone((g) => [...g, r.id]);
    try { await more.threadState(r.id, 'remove_history'); await live.reload(); } catch (e: any) { setErr(e.message); setGone((g) => g.filter((x) => x !== r.id)); }
  });
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34} style={{ marginBottom: 6 }}>Moves</H>
    {!!err && <T color={C.red}>{err}</T>}
    {!!rate && <Pressable accessibilityRole="button" onPress={() => router.push(`/request/${rate.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, marginVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}><Icon name="star" color="#B07D00" /><View style={{ flex: 1 }}><T bold>How did {rate.moverName} do?</T><T size={14} color={C.mut}>Rate your move. It takes under a minute.</T></View><Icon name="chev" size={20} /></Pressable>}
    {!session ? <View style={{ gap: 12, marginTop: 10 }}><T color={C.mut}>Sign in or sign up to see your requests and bookings.</T><Btn title="Sign in or sign up" onPress={() => router.push('/auth')} /></View>
      : loading && !data ? <T color={C.mut}>Loading</T> : error && !data ? <T color={C.mut}>{error}</T>
      : !rows.length ? <View style={{ gap: 12, marginTop: 10 }}><T color={C.mut}>No requests yet. Add your stuff, then ask a mover for their price.</T><Btn title="Find my mover" onPress={() => router.push('/movers')} /></View>
      : <>{open.map((r) => <LiveRow key={r.id} r={r} />)}{done.length > 0 && <><H size={20} style={{ marginTop: 24 }}>Earlier</H>{done.map((r) => <LiveRow key={r.id} r={r} onRemove={['cancelled', 'declined', 'completed', 'booked'].includes(r.status) ? () => remove(r) : undefined} />)}<T size={13} color={C.mut} style={{ marginTop: 8 }}>Swipe left on a finished or cancelled move to remove it from your list. Your mover keeps their record.</T></>}</>}
  </ScrollView>;
}
export default function Moves() {
  const { demo } = useStore();
  return demo ? <DemoMoves /> : <LiveMoves />;
}
function DemoMoves() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), { width } = useWindowDimensions(), { move, mover, edit, cancel } = useStore(), m = mover(move.moverId), L = measure(move.items), w = width - 40;
  const ask = () => { if (Platform.OS === 'web') return cancel(); Alert.alert(`Cancel with ${m?.name}?`, 'Your item list stays saved.', [{ text: 'Keep my move', style: 'cancel' }, { text: 'Cancel booking', style: 'destructive', onPress: cancel }]); };
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34} style={{ marginBottom: 14 }}>Moves</H>
    {move.status !== 'booked' || !m ? <View style={{ backgroundColor: C.green, borderRadius: 24, overflow: 'hidden' }}><View style={{ padding: 20, paddingBottom: 8 }}><H size={26} color="#fff">{move.status === 'plan' ? 'Your truck is still blank' : move.status === 'sent' ? `Waiting on ${m?.name ?? 'your mover'}` : 'You have an offer'}</H><T color={C.onGreen} style={{ marginTop: 6 }}>{move.status === 'plan' ? `Pick a mover for ${shortDate(move.date)} and it gets their paint job.` : 'Look over the terms, then book to lock it in.'}</T></View><LoadedTruck items={move.items} w={w} /><View style={{ backgroundColor: C.night, padding: 18, marginTop: -14 }}><Btn kind="white" title={move.status === 'plan' ? 'Find my mover' : 'View request'} onPress={() => router.push(move.status === 'plan' ? '/movers' : '/offer')} /></View></View>
      : <><View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: m.tint }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 18, paddingBottom: 4 }}><View><H size={29}>{shortDate(move.date)}</H><T>Arrives {move.window}</T></View><View style={{ alignItems: 'flex-end' }}><H size={29}>{Math.max(0, daysUntil(move.date))}</H><T>days left</T></View></View><Truck m={m} w={w} /><View style={{ backgroundColor: C.night, marginTop: -13, paddingTop: 22, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }}><T bold color="#fff">{m.name}</T><T size={15} color="#C9DBD0">{move.offer?.pricing === 'hourly' ? `${money(move.offer.rate ?? 0)} an hour, about ${money(move.offer.total)}` : `${money(move.offer?.total ?? 0)} fixed price`}</T></View><Round icon="chat" label="Message" bg={C.night2} color="#fff" onPress={() => router.push('/thread')} /></View></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 24 }}><H>Before the truck comes</H><T size={15} color={C.mut}>{move.done.length} of {TASKS.length} done</T></View>
        {TASKS.map(([id, name]) => { const on = move.done.includes(id); return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} disabled={id === 'book'} onPress={() => { tap(); edit({ done: on ? move.done.filter((x) => x !== id) : [...move.done, id] }); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 58, borderBottomWidth: 1, borderColor: C.line }}><View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? C.green : '#9DB0A4', backgroundColor: on ? C.green : '#fff', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={16} color="#fff" />}</View><T style={{ flex: 1, textDecorationLine: on ? 'line-through' : 'none' }}>{name}</T></Pressable>; })}
        <H style={{ marginTop: 24 }}>Manage</H><Row title="Edit your items" sub={`${L.count} items, ${L.pct}% of the truck`} onPress={() => router.push('/items')} /><Row title="Cancel this booking" sub={longDate(move.date)} onPress={ask} /></>}
  </ScrollView>;
}
