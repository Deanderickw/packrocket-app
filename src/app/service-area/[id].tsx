import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadServiceArea, sampleArea, summary, type ServiceArea } from '../../lib/serviceArea';
import { useStore } from '../../lib/store';
import { back, Icon, Round, T } from '../../ui/kit';
import { ServiceFullMap, type FullMapHandle } from '../../ui/ServiceMap';
import { C, shadow } from '../../ui/theme';

// The full service area: an interactive map with the mover's covered towns, and underneath it a
// list of those towns that opens and closes so it never has to cover the map.
export default function ServiceAreaScreen() {
  const { id, sample, list } = useLocalSearchParams<{ id: string; sample?: string; list?: string }>(), s = useStore(), m = s.mover(id);
  const [area, setArea] = useState<ServiceArea | null>(sample && m ? sampleArea(m) : null), [err, setErr] = useState('');
  const [open, setOpen] = useState(list === '1'), [selected, setSelected] = useState<string>();
  const map = useRef<FullMapHandle>(null), { top, bottom } = useSafeAreaInsets(), { height } = useWindowDimensions();
  useEffect(() => { if (!sample) loadServiceArea(id).then(setArea).catch((e) => setErr(e.message)); }, [id, sample]);

  const byState = new Map<string, string[]>();
  area?.towns.forEach((t) => { const k = t.state || 'Other places'; byState.set(k, [...(byState.get(k) ?? []), t.name]); });
  const n = area?.towns.length ?? 0, closed = 64 + bottom, sheet = open ? Math.min(height * 0.48, 420) + bottom : closed;

  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    {!area ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{err ? <T color={C.mut}>{err}</T> : <ActivityIndicator color={C.green} />}</View>
      : <ServiceFullMap ref={map} area={area} bottomInset={sheet} selected={selected} onSelect={setSelected} />}

    <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
      <View style={[{ backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, height: 44, justifyContent: 'center' }, shadow]}><T bold size={17}>Service area</T></View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {area && n > 0 && <View style={[{ borderRadius: 22 }, shadow]}><Round icon="map" label="Show all service locations" bg="#fff" onPress={() => { setSelected(undefined); map.current?.showAll(); }} /></View>}
        <View style={[{ borderRadius: 22 }, shadow]}><Round icon="close" label="Close" bg="#fff" onPress={back} /></View>
      </View>
    </View>

    {area && <View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheet, backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderTopWidth: 1, borderColor: C.line }, shadow]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={open ? 'Hide the city list' : 'Show the city list'} onPress={() => setOpen(!open)}
        style={{ height: 64, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}><T bold size={16}>{summary(area, m)}</T>{n > 0 && <T size={13} color={C.mut}>{open ? 'Tap a city to find it on the map' : 'Show the list of cities'}</T>}</View>
        {n > 0 && <View style={{ transform: [{ rotate: open ? '90deg' : '-90deg' }] }}><Icon name="chev" color={C.mut} /></View>}
      </Pressable>
      {open && <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20, gap: 16 }} style={{ borderTopWidth: 1, borderColor: C.line }}>
        {[...byState].map(([st, towns]) => <View key={st} style={{ paddingTop: 14 }}>
          <T size={13} bold color={C.mut} style={{ marginBottom: 4 }}>{st}</T>
          {towns.map((t) => <Pressable key={t} accessibilityRole="button" accessibilityLabel={`Show ${t} on the map`} onPress={() => map.current?.focus(t)}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderColor: C.line, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t === selected ? C.green : C.faint }} />
            <T style={{ flex: 1 }} bold={t === selected}>{t}</T>
          </Pressable>)}
        </View>)}
        {area.moveTypes ? <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="truck" /><View style={{ flex: 1 }}><T bold>Moves they take</T><T color={C.mut}>{[area.moveTypes.local && 'Local', area.moveTypes.longDistance && 'Long-distance', area.moveTypes.interstate && 'State to state'].filter(Boolean).join(', ') || 'Ask this mover'}</T></View></View>
          : area.longDistance && <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="truck" /><View style={{ flex: 1 }}><T bold>Long-distance moves</T><T color={C.mut}>{area.longDistanceNotes.join(', ') || 'This mover also takes out-of-state moves.'}</T></View></View>}
        <T size={13} color={C.mut}>The map shows each place the mover lists and the area right around it. Ask them to confirm your exact address.</T>
      </ScrollView>}
    </View>}
  </View>;
}
