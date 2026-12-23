import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../lib/store';
import { api, truckFor, useLive } from '../../lib/live';
import { Truck } from '../../ui/kit';
import { H, Icon, T, Thumb } from '../../ui/kit';
import { C } from '../../ui/theme';

export default function Inbox() {
  const { top } = useSafeAreaInsets(), s = useStore(), mine = s.move.status === 'booked' ? s.mover(s.move.moverId) : undefined;
  const live = useLive(api.requests, 15000, !s.demo), booked = (live.data ?? []).filter((r) => r.status === 'booked');
  const rows = s.demo ? [mine, ...s.kept.map((k) => s.mover(k)).filter((m) => m?.id !== mine?.id)].filter((m) => !!m) : [];
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 28 }}><H size={34}>Messages</H>
    {rows.map((m) => <Pressable key={m.id} accessibilityRole="button" onPress={() => router.push(m === mine ? '/thread' : `/mover/${m.id}`)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: C.line }}><Thumb m={m} w={74} h={58} /><View style={{ flex: 1 }}><T bold>{m.name}</T><T size={15} color={C.mut} numberOfLines={2}>{m === mine ? s.move.messages.at(-1)?.text : 'On your shortlist. Chat opens if you book.'}</T></View></Pressable>)}
    {booked.map((r) => <Pressable key={r.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/thread', params: { lead: r.id } })} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: C.line }}><View style={{ width: 74, height: 58, borderRadius: 14, backgroundColor: truckFor(r).tint, alignItems: 'center', justifyContent: 'center' }}><Truck m={truckFor(r)} w={66} /></View><View style={{ flex: 1 }}><T bold>{r.moverName}</T><T size={15} color={C.mut} numberOfLines={2}>{r.lastMessage?.body ?? 'Say hi'}</T></View>{r.unreadCount > 0 && <View style={{ minWidth: 22, height: 22, borderRadius: 22, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><T size={13} bold color="#fff">{r.unreadCount}</T></View>}</Pressable>)}
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 20, backgroundColor: C.fill, borderRadius: 18, padding: 16 }}><Icon name="lock" /><T size={15} style={{ flex: 1 }}>Chat opens when you book. Your number stays private until then, so nobody can spam you.</T></View>
  </ScrollView>;
}
