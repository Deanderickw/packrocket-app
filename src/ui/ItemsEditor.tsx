import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITEMS, measure } from '../lib/load';
import { useStore } from '../lib/store';
import type { ArtName } from './art';
import { Art, H, LoadedTruck, Round, T } from './kit';
import { C } from './theme';
import { column, PAGE, useLayout } from '../lib/layout';
import { Grid } from './Grid';

// The truck inventory: the My items tab and the request form's "Add items" both use it.
export function ItemsEditor({ footer, onCancel, sheet, bottom = 0 }: { footer: (count: number) => ReactNode; onCancel?: () => void; sheet?: boolean; bottom?: number }) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets(), top = sheet ? 4 : insets.top, { move, setItem } = useStore(), L = measure(move.items);
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ backgroundColor: C.green, paddingTop: top + 12 }}><View style={[column(PAGE), { paddingHorizontal: wide ? 32 : 20, flexDirection: 'row', justifyContent: 'space-between' }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{onCancel && <Round icon="back" label="Back to your request" bg="#fff" onPress={onCancel} />}<H size={30} color="#fff">What's moving?</H></View><View style={{ alignItems: 'flex-end' }}><H size={26} color="#fff">{L.pct}%</H><T size={13} color={C.onGreen}>of a 16 ft truck</T></View></View><View style={{ height: 14, backgroundColor: C.night, position: 'absolute', left: 0, right: 0, bottom: 0 }} /><View style={{ alignItems: 'center', marginTop: -14, marginBottom: 4 }}><LoadedTruck items={move.items} w={wide ? 400 : 270} /></View></View>
    <ScrollView contentContainerStyle={[{ paddingHorizontal: wide ? 32 : 20, paddingBottom: 24 }, column(PAGE)]}>
      {/* iPad: the rooms sit side by side, two or three across. */}
      <Grid min={300} max={3} gap={32}>{['Living room', 'Bedroom', 'Boxes'].map((room) => <View key={room} style={{ paddingTop: 22 }}><H>{room}</H>{ITEMS.filter((i) => i.room === room).map((i) => { const q = move.items[i.id] ?? 0; return <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, borderBottomWidth: 1, borderColor: C.line }}><View style={{ opacity: q ? 1 : 0.45 }}><Art name={i.art as ArtName} w={48} h={46} /></View><View style={{ flex: 1 }}><T bold>{i.name}</T>{!!i.note && <T size={14} color={C.mut}>{i.note}</T>}</View><Round icon="minus" label={`Remove one ${i.name}`} bg="#fff" color={q ? C.green : '#C4C4C4'} onPress={() => setItem(i.id, q - 1)} /><T bold style={{ minWidth: 22, textAlign: 'center' }}>{q}</T><Round icon="plus" label={`Add one ${i.name}`} bg="#fff" color={C.green} onPress={() => setItem(i.id, q + 1)} /></View>; })}</View>)}</Grid>
    </ScrollView>
    <View style={{ paddingHorizontal: 20, paddingVertical: 12, marginBottom: bottom, borderTopWidth: 1, borderColor: C.line, backgroundColor: '#fff' }}><View style={column(560)}>{footer(L.count)}</View></View>
  </View>;
}
