import { useTabSpace } from '../../ui/TabBar';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../lib/store';
import { Conversations } from '../../ui/Conversations';
import { H, Icon, T, Thumb } from '../../ui/kit';
import { C } from '../../ui/theme';

export default function Inbox() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), s = useStore(), mine = s.move.status === 'booked' ? s.mover(s.move.moverId) : undefined;
  const rows = s.demo ? [mine, ...s.kept.map((k) => s.mover(k)).filter((m) => m?.id !== mine?.id)].filter((m) => !!m) : [];
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34}>Messages</H>
    {rows.map((m) => <Pressable key={m.id} accessibilityRole="button" onPress={() => router.push(m === mine ? '/thread' : `/mover/${m.id}`)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: C.line }}><Thumb m={m} w={74} h={58} /><View style={{ flex: 1 }}><T bold>{m.name}</T><T size={15} color={C.mut} numberOfLines={2}>{m === mine ? s.move.messages.at(-1)?.text : 'On your shortlist. Chat opens if you book.'}</T></View></Pressable>)}
    {!s.demo && <Conversations role="customer" />}
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}><Icon name="lock" size={18} color={C.mut} /><T size={15} color={C.mut} style={{ flex: 1 }}>Chat opens when you book. Your number stays private until then, so nobody can spam you.</T></View>
  </ScrollView>;
}
