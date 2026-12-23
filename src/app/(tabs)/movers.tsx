import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estimate, shortDate } from '../../lib/load';
import { useStore } from '../../lib/store';
import { Deck } from '../../ui/Deck';
import { Empty, H, Icon, Round, Segments, Stars, T, Thumb } from '../../ui/kit';
import { MoverMap } from '../../ui/MoverMap';
import { useTabSpace } from '../../ui/TabBar';
import { C } from '../../ui/theme';

const MODES = ['Swipe', 'List', 'Map'] as const, SORTS = ['Best fit', 'Price', 'Rating'] as const;
export default function Movers() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), p = useLocalSearchParams<{ mode?: string; q?: string }>(), s = useStore();
  const [mode, setMode] = useState<(typeof MODES)[number]>('Swipe'), [q, setQ] = useState(''), [sort, setSort] = useState<(typeof SORTS)[number]>('Best fit'), [index, setIndex] = useState(0);
  useEffect(() => { if (p.mode === 'List' || p.mode === 'Map') { setMode(p.mode); setQ(p.q ?? ''); router.setParams({ mode: undefined, q: undefined }); } }, [p.mode, p.q]);
  useEffect(() => setIndex(0), [s.demo, s.place]);
  const rows = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), price = (m: (typeof s.movers)[number]) => estimate(m, s.move.items).total ?? m.from ?? Infinity;
    const r = s.movers.filter((m) => { const t = [m.name, m.city, m.area, m.tagline, ...m.services].join(' ').toLowerCase(); return w.every((x) => t.includes(x)); });
    return sort === 'Best fit' ? r : [...r].sort((a, b) => sort === 'Price' ? price(a) - price(b) : (b.rating ?? 0) - (a.rating ?? 0));
  }, [q, sort, s.movers, s.move.items]);
  return <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: top + 6, paddingBottom: mode === 'Map' ? 0 : space }}>
    <View style={{ paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><H size={28}>{s.move.date ? `Movers for ${shortDate(s.move.date).split(', ')[1]}` : s.demo && s.place ? `Movers near ${s.place.split(',')[0]}` : 'Movers'}</H><Pressable accessibilityRole="button" accessibilityLabel={s.move.date ? 'Edit your move date and addresses' : 'Add your move date and addresses'} onPress={() => router.push('/details')} style={({ pressed }) => ({ height: 40, borderRadius: 99, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: pressed ? C.fill : '#fff' })}><Icon name="pin" size={17} /><T size={15} bold>{s.move.date && s.move.from ? 'Move details' : 'Add move details'}</T></Pressable></View>
    {!s.demo && <Pressable accessibilityRole="button" accessibilityLabel={`Looking for movers ${s.place ? 'near ' + s.place : 'anywhere'}. Change where to look.`} onPress={() => router.push('/place')} style={{ marginHorizontal: 20, marginTop: 4, height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}><Icon name="map" size={16} color={C.mut} /><T size={15} color={C.mut}>{s.place ? `Near ${s.place}` : 'Anywhere'}</T><T size={15} bold color={C.green}>Change</T></Pressable>}
    <View style={{ paddingHorizontal: 20, paddingVertical: 10 }}><Segments options={MODES} value={mode} onChange={setMode} /></View>
    {s.loading ? <View style={{ flex: 1, justifyContent: 'center', gap: 12 }}><ActivityIndicator color={C.green} /><T color={C.mut} style={{ textAlign: 'center' }}>Finding movers near {s.place}</T></View>
      : !s.movers.length ? <Empty title={s.failed ? 'Can’t reach PackRocket' : 'No movers here yet'} text={s.failed ? 'Check your connection, then try again.' : s.place ? `We don't have movers near ${s.place} yet. Try a bigger city close by, or look anywhere.` : 'No movers listed yet. Check back soon.'} action={s.failed ? 'Try again' : 'Look somewhere else'} onPress={s.failed ? s.retry : () => router.push('/place')} />
      : mode === 'Swipe' ? <Deck movers={s.movers} index={index} setIndex={setIndex} onRestart={() => setIndex(0)} /> : mode === 'Map' ? <MoverMap movers={s.movers} />
      : <FlatList data={rows} keyExtractor={(m) => m.id} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
        ListHeaderComponent={<View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 15, backgroundColor: C.fill, paddingHorizontal: 14 }}><Icon name="search" size={20} color={C.mut} /><TextInput accessibilityLabel="Search movers" value={q} onChangeText={setQ} placeholder="Try stairs, piano or packing" placeholderTextColor={C.mut} clearButtonMode="while-editing" autoCorrect={false} style={{ flex: 1, fontSize: 16, color: C.ink, height: 50 }} /></View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{SORTS.map((x) => <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: x === sort }} onPress={() => setSort(x)} style={{ height: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 99, borderWidth: 1, borderColor: x === sort ? C.ink : '#CBD7D0', backgroundColor: x === sort ? C.ink : '#fff' }}><T size={15} bold color={x === sort ? '#fff' : C.ink}>{x}</T></Pressable>)}</View></View>}
        ListEmptyComponent={<T color={C.mut} style={{ textAlign: 'center', padding: 30 }}>No movers match that. Try a service or a neighborhood.</T>}
        renderItem={({ item: m }) => { const e = estimate(m, s.move.items); return <Pressable accessibilityRole="button" onPress={() => router.push(`/mover/${m.id}`)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}><Thumb m={m} /><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', gap: 8 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{m.name}</T><Stars m={m} size={15} /></View><T size={14} color={C.mut} numberOfLines={2}>{m.tagline}</T><T bold style={{ marginTop: 3 }}>{e.label}</T></View></Pressable>; }} />}
  </View>;
}
