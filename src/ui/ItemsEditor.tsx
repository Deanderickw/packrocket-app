import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITEMS, measure } from '../lib/load';
import { useStore } from '../lib/store';
import type { ArtName } from './art';
import { Art, Btn, H, Icon, LoadedTruck, Round, Segments, T } from './kit';
import { Field } from './form';
import { C } from './theme';
import { column, PAGE, useLayout } from '../lib/layout';
import { Grid } from './Grid';

// The truck inventory: the My items tab and the request form's "Add items" both use it.
export function ItemsEditor({ footer, onCancel, sheet, bottom = 0, clear = 0 }: { footer: (count: number) => ReactNode; onCancel?: () => void; sheet?: boolean; bottom?: number; clear?: number }) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets(), top = sheet ? 4 : insets.top, { move, setItem, addOther, setOther } = useStore(), L = measure(move.items, move.other);
  const [name, setName] = useState(''), [size, setSize] = useState<'Small' | 'Medium' | 'Large'>('Medium');
  const other = move.other ?? [], add = () => { if (!name.trim()) return; addOther(name, size); setName(''); };
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ backgroundColor: C.green, paddingTop: top + 12 }}><View style={[column(PAGE), { paddingHorizontal: wide ? 32 : 20, flexDirection: 'row', justifyContent: 'space-between' }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{onCancel && <Round icon="back" label="Back to your request" bg="#fff" onPress={onCancel} />}<H size={30} color="#fff">What's moving?</H></View><View style={{ alignItems: 'flex-end' }}><H size={26} color="#fff">{L.pct}%</H><T size={13} color={C.onGreen}>of a 16 ft truck</T></View></View><View style={{ height: 14, backgroundColor: C.night, position: 'absolute', left: 0, right: 0, bottom: 0 }} /><View style={{ alignItems: 'center', marginTop: -14, marginBottom: 4 }}><LoadedTruck items={move.items} w={wide ? 400 : 270} /></View></View>
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[{ paddingHorizontal: wide ? 32 : 20, paddingBottom: 24 }, column(PAGE)]}>
      {/* iPad: the rooms sit side by side, two or three across. */}
      <Grid min={300} max={3} gap={32}>{['Living room', 'Bedroom', 'Boxes'].map((room) => <View key={room} style={{ paddingTop: 22 }}><H>{room}</H>{ITEMS.filter((i) => i.room === room).map((i) => { const q = move.items[i.id] ?? 0; return <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, borderBottomWidth: 1, borderColor: C.line }}><View style={{ opacity: q ? 1 : 0.45 }}><Art name={i.art as ArtName} w={48} h={46} /></View><View style={{ flex: 1 }}><T bold>{i.name}</T>{!!i.note && <T size={14} color={C.mut}>{i.note}</T>}</View><Round icon="minus" label={`Remove one ${i.name}`} bg="#fff" color={q ? C.green : '#C4C4C4'} onPress={() => setItem(i.id, q - 1)} /><T bold style={{ minWidth: 22, textAlign: 'center' }}>{q}</T><Round icon="plus" label={`Add one ${i.name}`} bg="#fff" color={C.green} onPress={() => setItem(i.id, q + 1)} /></View>; })}</View>)}</Grid>
      {/* Anything not on the list: the customer types it in and picks a rough size, which counts toward the truck. */}
      <View style={[{ paddingTop: 26, gap: 12 }, column(640)]}>
        <View><H>Something else?</H><T size={14} color={C.mut}>Add anything that isn't listed, like a treadmill, safe or pool table.</T></View>
        {other.map((o, i) => <View key={`${o.name}-${o.size}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ width: 48, height: 46, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }}><Icon name="box" color={C.green} size={22} /></View>
          <View style={{ flex: 1 }}><T bold numberOfLines={2}>{o.name}</T><T size={14} color={C.mut}>{o.size}</T></View>
          <Round icon="minus" label={`Remove one ${o.name}`} bg="#fff" color={C.green} onPress={() => setOther(i, o.qty - 1)} />
          <T bold style={{ minWidth: 22, textAlign: 'center' }}>{o.qty}</T>
          <Round icon="plus" label={`Add one ${o.name}`} bg="#fff" color={C.green} onPress={() => setOther(i, o.qty + 1)} />
        </View>)}
        <Field label="Item name" value={name} onChange={setName} placeholder="Treadmill" returnKeyType="done" onSubmitEditing={add} />
        <View style={{ gap: 6 }}><T size={14} bold color={C.mut}>How big is it?</T><Segments options={['Small', 'Medium', 'Large'] as const} value={size} onChange={setSize} /></View>
        <Btn title="Add item" kind="soft" disabled={!name.trim()} onPress={add} />
      </View>
    </ScrollView>
    {/* On the My items tab the bar's green circle rises into this strip, so the strip adds room for it (`clear`). */}
    <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 + clear, marginBottom: bottom, borderTopWidth: 1, borderColor: C.line, backgroundColor: '#fff' }}><View style={column(560)}>{footer(L.count)}</View></View>
  </View>;
}
