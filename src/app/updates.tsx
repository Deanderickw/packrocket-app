import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { measure, shortDate } from '../lib/load';
import { useStore } from '../lib/store';
import type { ArtName } from '../ui/art';
import { Art, back, H, Icon, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function Updates() {
  const { move, mover, movers } = useStore(), m = mover(move.moverId), L = measure(move.items);
  const go = (to: string) => () => { back(); router.push(to as never); };
  const rows: [string, string, ArtName, () => void][] = move.status === 'booked' && m
    ? [[`${m.name} sent you a message`, move.messages.at(-1)?.text ?? '', 'it-sofa', go('/thread')], ['Reserve a parking spot', 'From your move plan', 'truck', go('/moves')]]
    : move.status === 'offer' && m ? [[`${m.name} can take your move`, 'Look over the terms', 'truck', go('/offer')]]
    : [[L.count ? `${L.count} items on your list` : 'Add your items', 'Prices get sharper with the full list', 'it-sofa', go('/items')], [`${movers.length} movers to look through`, move.date ? `For ${shortDate(move.date)}` : 'Pick a date for sharper prices', 'truck', go('/movers')]];
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: 22 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><H size={30}>Updates</H><Round icon="close" label="Close" onPress={back} /></View>
    {rows.map(([title, sub, art, onPress]) => <Pressable key={title} accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, borderBottomWidth: 1, borderColor: C.line }}><Art name={art} w={50} h={44} /><View style={{ flex: 1 }}><T bold>{title}</T>{!!sub && <T size={14} color={C.mut} numberOfLines={1}>{sub}</T>}</View><Icon name="chev" size={20} /></Pressable>)}
  </ScrollView>;
}
