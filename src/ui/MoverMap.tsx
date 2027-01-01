import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { router } from 'expo-router';
import { estimate } from '../lib/load';
import { useStore } from '../lib/store';
import type { Mover } from '../lib/types';
import { Empty, Stars, T, Thumb } from './kit';
import { C, shadow } from './theme';
import { useTabSpace } from './TabBar';

export function MoverMap({ movers }: { movers: Mover[] }) {
  // The map runs under the bottom bar; the card sits clear of the bar and the circle above it.
  const space = useTabSpace(), { move } = useStore(), pins = useMemo(() => movers.filter((m) => m.lat != null && m.lng != null), [movers]), [id, setId] = useState(pins[0]?.id), sel = pins.find((m) => m.id === id) ?? pins[0];
  const region = useMemo(() => { const a = pins.map((m) => m.lat!), o = pins.map((m) => m.lng!); const la = Math.min(...a), lb = Math.max(...a), oa = Math.min(...o), ob = Math.max(...o); return { latitude: (la + lb) / 2 - (lb - la) * 0.25, longitude: (oa + ob) / 2, latitudeDelta: Math.max(0.05, (lb - la) * 2.1), longitudeDelta: Math.max(0.05, (ob - oa) * 1.6) }; }, [pins]);
  if (!sel) return <Empty title="Nothing to map yet" text="Movers show up here once we know where they are based." />;
  return <View style={{ flex: 1 }}><MapView style={{ flex: 1 }} initialRegion={region} showsPointsOfInterests={false} mapPadding={{ top: 0, left: 0, right: 0, bottom: space + 140 }}>
    {pins.map((m) => { const on = m.id === sel.id, e = estimate(m, move.items, move.other); return <Marker key={`${m.id}${on}`} coordinate={{ latitude: m.lat!, longitude: m.lng! }} onPress={() => setId(m.id)} zIndex={on ? 5 : 1}><View style={[{ height: 40, borderRadius: 13, paddingLeft: 6, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: on ? C.ink : '#fff' }, shadow]}><View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: m.color, alignItems: 'center', justifyContent: 'center' }}><T size={15} bold color={m.onColor}>{m.name[0]}</T></View><T size={15} bold color={on ? '#fff' : C.ink}>{e.total ? `$${Math.round(e.total)}` : m.from ? `$${m.from}+` : 'Quote'}</T></View></Marker>; })}
  </MapView>
    <Pressable accessibilityRole="button" onPress={() => router.push(`/mover/${sel.id}`)} style={[{ position: 'absolute', left: 16, right: 16, bottom: space + 36, backgroundColor: '#fff', borderRadius: 20, padding: 12, flexDirection: 'row', gap: 14, alignItems: 'center' }, shadow]}><Thumb m={sel} /><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T bold numberOfLines={1} style={{ flex: 1 }}>{sel.name}</T><Stars m={sel} size={15} /></View><T size={14} color={C.mut}>{sel.city}</T><T bold>{estimate(sel, move.items, move.other).label}</T></View></Pressable></View>;
}
