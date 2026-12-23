import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITEMS, measure } from '../../lib/load';
import { useStore } from '../../lib/store';
import type { ArtName } from '../../ui/art';
import { Art, Btn, H, LoadedTruck, Round, T } from '../../ui/kit';
import { C } from '../../ui/theme';

export default function Items() {
  const { top } = useSafeAreaInsets(), { move, setItem } = useStore(), L = measure(move.items);
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ paddingTop: top + 12, borderBottomWidth: 1, borderColor: C.line }}><View style={{ paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between' }}><H size={30}>What's moving?</H><View style={{ alignItems: 'flex-end' }}><H size={26}>{L.pct}%</H><T size={13} color={C.mut}>of a 16 ft truck</T></View></View><View style={{ height: 14, backgroundColor: C.fill, position: 'absolute', left: 0, right: 0, bottom: 0 }} /><View style={{ alignItems: 'center', marginTop: -14, marginBottom: 4 }}><LoadedTruck items={move.items} w={270} /></View></View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
      {['Living room', 'Bedroom', 'Boxes'].map((room) => <View key={room} style={{ paddingTop: 22 }}><H>{room}</H>{ITEMS.filter((i) => i.room === room).map((i) => { const q = move.items[i.id] ?? 0; return <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, borderBottomWidth: 1, borderColor: C.line }}><View style={{ opacity: q ? 1 : 0.45 }}><Art name={i.art as ArtName} w={48} h={46} /></View><View style={{ flex: 1 }}><T bold>{i.name}</T>{!!i.note && <T size={14} color={C.mut}>{i.note}</T>}</View><Round icon="minus" label={`Remove one ${i.name}`} bg={C.fill} color={q ? C.ink : C.faint} onPress={() => setItem(i.id, q - 1)} /><T bold style={{ minWidth: 22, textAlign: 'center' }}>{q}</T><Round icon="plus" label={`Add one ${i.name}`} bg={C.fill} color={C.ink} onPress={() => setItem(i.id, q + 1)} /></View>; })}</View>)}
    </ScrollView>
    <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderColor: C.line }}><Btn title={L.count ? `See movers for ${L.count} items` : 'Add an item to start'} disabled={!L.count} onPress={() => router.push('/movers')} /></View>
  </View>;
}
