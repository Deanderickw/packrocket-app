import { currentPlace } from '../../lib/locate';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estimate, shortDate } from '../../lib/load';
import { offers, SERVICES, serviceById, type ServiceId } from '../../lib/services';
import { useStore } from '../../lib/store';
import type { Mover } from '../../lib/types';
import { Deck } from '../../ui/Deck';
import { Btn, Empty, H, Icon, Segments, Stars, T, Thumb } from '../../ui/kit';
import { MoverMap } from '../../ui/MoverMap';
import { useTabSpace } from '../../ui/TabBar';
import { ErrorLine } from '../../ui/form';
import { C } from '../../ui/theme';
import { column, PAGE, useLayout } from '../../lib/layout';

const MODES = ['Swipe', 'List', 'Map'] as const, SORTS = ['Best fit', 'Price', 'Rating'] as const;

function Row({ m, note }: { m: Mover; note?: string }) {
  const s = useStore(), e = estimate(m, s.move.items, s.move.other);
  return <Pressable accessibilityRole="button" onPress={() => router.push(`/mover/${m.id}`)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
    <Thumb m={m} />
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><T bold numberOfLines={1} style={{ flexShrink: 1 }}>{m.name}</T>{m.verified && <Icon name="check" size={15} color={C.green} />}<View style={{ flex: 1 }} /><Stars m={m} size={15} /></View>
      <T size={14} color={C.mut} numberOfLines={2}>{m.tagline}</T>
      {m.coverage === 'farther' && <T size={14} color={C.mut}>Farther out{m.distance ? ` · ${Math.round(m.distance)} miles` : ''}</T>}
      {!!note && <T size={14} color="#8A5A00">{note}</T>}
      <T bold style={{ marginTop: 3 }}>{e.label}</T>
    </View>
  </Pressable>;
}

// When nobody near the customer lists the service they picked: say so plainly, then offer ways
// forward. Every mover shown here is labeled as not listing that service.
function NoExact({ id, others, setService }: { id: ServiceId; others: Mover[]; setService: (id?: ServiceId) => void }) {
  const s = useStore(), space = useTabSpace(), sv = serviceById(id)!, where = s.place ? ` near ${s.place}` : '';
  const related = SERVICES.filter((x) => x.id !== id).map((x) => ({ x, n: s.movers.filter((m) => offers(m, x.id)).length })).filter((r) => r.n > 0).slice(0, 4);
  return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[{ paddingHorizontal: 20, paddingBottom: space + 30, gap: 12 }, column()]}>
    <View style={{ paddingTop: 10, gap: 6 }}>
      <H size={20}>No movers list {sv.label.toLowerCase()}{where} yet</H>
      <T color={C.mut}>{s.place ? 'Try looking farther, or pick another place.' : 'Set your location to find movers near you.'}</T>
    </View>
    <View style={{ gap: 10 }}>
      {!!s.place && s.within < 100 && <Btn kind="outline" title={s.within ? 'Look within 100 miles' : 'Look within 50 miles'} onPress={() => s.setWithin(s.within ? 100 : 50)} />}
      <Btn kind="outline" title={s.place ? 'Change location' : 'Set your location'} onPress={() => router.push('/place')} />
    </View>
    {related.length > 0 && <View style={{ marginTop: 8 }}>
      <H>Other services nearby</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{related.map(({ x, n }) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.label}, ${n} ${n === 1 ? 'mover' : 'movers'}`} onPress={() => setService(x.id)} style={{ height: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 99, borderWidth: 1, borderColor: C.border }}><T size={15}>{x.label} · {n}</T></Pressable>)}</View>
    </View>}
    {others.length > 0 && <View style={{ marginTop: 8 }}>
      <H>Movers{where}</H>
      <T size={14} color={C.mut}>These movers don't list {sv.label.toLowerCase()}. Ask before you hire one.</T>
      {others.map((m) => <Row key={m.id} m={m} note={`Doesn't list ${sv.short.toLowerCase()}`} />)}
    </View>}
  </ScrollView>;
}

// No location yet: ask for one first, rather than showing movers from other cities and states.
// Location permission is asked only if they tap the button, after this explains why.
function FindNearYou({ top }: { top: number }) {
  const s = useStore(), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const here = async () => { if (busy) return; setErr(''); setBusy(true); try { s.search(await currentPlace()); } catch (e: any) { setErr(e.message); } setBusy(false); };
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={[{ paddingTop: top + 24, paddingHorizontal: 24, paddingBottom: 40, gap: 14 }, column(560)]}>
    <Icon name="pin" size={32} color={C.green} />
    <H size={30}>Find movers near you</H>
    <T color={C.mut}>PackRocket shows moving companies that work where your move starts. Your location is only used to find them.</T>
    <Btn title={busy ? 'Finding you…' : 'Use my current location'} disabled={busy} onPress={here} />
    <Btn kind="outline" title="Enter city or ZIP code" onPress={() => router.push('/place')} />
    <ErrorLine text={err} />
    <T size={14} color={C.mut}>No account needed to look around. You'll sign in when you send a request.</T>
  </ScrollView>;
}

export default function Movers() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), p = useLocalSearchParams<{ mode?: string; q?: string; service?: string }>(), s = useStore();
  // iPad: the list becomes a grid of mover rows, two or three across.
  const { wide, cols } = useLayout(), n = cols(340, 3);
  const [mode, setMode] = useState<(typeof MODES)[number]>('Swipe'), [q, setQ] = useState(''), [sort, setSort] = useState<(typeof SORTS)[number]>('Best fit'), [index, setIndex] = useState(0);
  const [service, setService] = useState<ServiceId>();
  useEffect(() => {
    if (p.service && serviceById(p.service)) { setService(p.service as ServiceId); setMode('List'); setQ(''); router.setParams({ service: undefined, mode: undefined }); return; }
    if (p.mode === 'List' || p.mode === 'Map') { setMode(p.mode); setQ(p.q ?? ''); router.setParams({ mode: undefined, q: undefined }); }
  }, [p.mode, p.q, p.service]);
  useEffect(() => setIndex(0), [s.place, service]);
  useFocusEffect(useCallback(() => { s.refreshIfStale(); }, [s.refreshIfStale])); // eslint-disable-line react-hooks/exhaustive-deps

  // Movers who offer the picked service, near the customer. Without a service, everyone nearby.
  const pool = useMemo(() => (service ? s.movers.filter((m) => offers(m, service)) : s.movers), [s.movers, service]);
  const rows = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), price = (m: Mover) => estimate(m, s.move.items, s.move.other).total ?? m.from ?? Infinity;
    const r = pool.filter((m) => { const t = [m.name, m.city, m.area, m.tagline, ...m.services].join(' ').toLowerCase(); return w.every((x) => t.includes(x)); });
    return sort === 'Best fit' ? r : [...r].sort((a, b) => sort === 'Price' ? price(a) - price(b) : (b.rating ?? 0) - (a.rating ?? 0));
  }, [q, sort, pool, s.move.items]);
  const sv = serviceById(service), noExact = !!service && !s.loading && s.movers.length > 0 && pool.length === 0;

  if (!s.place) return <FindNearYou top={top} />;
  return <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: top + 6, paddingBottom: 0 }}>
    <View style={[column(PAGE), { paddingHorizontal: wide ? 12 : 0 }]}>
    <View style={{ paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><H size={28}>{s.move.date ? `Movers for ${shortDate(s.move.date).split(', ')[1]}` : 'Movers'}</H><Pressable accessibilityRole="button" accessibilityLabel={s.move.date ? 'Edit your move date and addresses' : 'Add your move date and addresses'} onPress={() => router.push('/details')} style={({ pressed }) => ({ height: 40, borderRadius: 99, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: pressed ? C.fill : '#fff' })}><Icon name="pin" size={17} /><T size={15} bold>{s.move.date && s.move.from ? 'Move details' : 'Add move details'}</T></Pressable></View>
    {<Pressable accessibilityRole="button" accessibilityLabel={`Looking for movers ${s.place ? 'near ' + s.place : 'anywhere'}. Change where to look.`} onPress={() => router.push('/place')} style={{ marginHorizontal: 20, marginTop: 4, height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}><Icon name="map" size={16} color={C.mut} /><T size={15} color={C.mut}>{s.place ? `Near ${s.place}${s.within ? ` · within ${s.within} miles` : ''}` : 'Anywhere'}</T><T size={15} bold color={C.green}>Change</T></Pressable>}
    {!!sv && <View style={{ paddingHorizontal: 20, paddingTop: 6, flexDirection: 'row' }}><Pressable accessibilityRole="button" accessibilityLabel={`Showing movers for ${sv.label}. Clear this service.`} onPress={() => setService(undefined)} style={{ height: 38, borderRadius: 99, backgroundColor: C.ink, paddingLeft: 14, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T size={15} bold color="#fff">{sv.label}</T><Icon name="close" size={16} color="#fff" /></Pressable></View>}
    {!s.place && !!sv && <Pressable accessibilityRole="button" onPress={() => router.push('/place')} style={{ marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.border, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="pin" /><View style={{ flex: 1 }}><T bold>Set your location to find movers near you</T><T size={14} color={C.mut}>Showing movers everywhere for now.</T></View><Icon name="chev" color={C.mut} /></Pressable>}
    {!noExact && <View style={{ paddingHorizontal: 20, paddingVertical: 10, maxWidth: wide ? 460 : undefined }}><Segments options={MODES} value={mode} onChange={setMode} /></View>}
    </View>
    {s.loading ? <View style={{ flex: 1, justifyContent: 'center', gap: 12, padding: 24 }}><ActivityIndicator color={C.green} /><T color={C.mut} style={{ textAlign: 'center' }}>{s.waking ? 'Waking up PackRocket. This can take up to a minute.' : `Finding movers${s.place ? ` near ${s.place}` : ''}`}</T></View>
      : !s.movers.length ? <Empty title={s.failed ? 'PackRocket is taking a while' : 'No movers here yet'} text={s.failed ? 'Our server may still be waking up, or your connection dropped. Try again in a moment.' : s.place ? `We don't have movers near ${s.place} yet.${s.within < 100 ? ' Look farther, or pick another place.' : ' Try a bigger city close by.'}` : 'No movers listed yet. Check back soon.'} action={s.failed ? 'Try again' : s.place && s.within < 100 ? (s.within ? 'Look within 100 miles' : 'Look within 50 miles') : 'Look somewhere else'} onPress={s.failed ? s.retry : s.place && s.within < 100 ? () => s.setWithin(s.within ? 100 : 50) : () => router.push('/place')} />
      : noExact ? <NoExact id={service!} others={s.movers} setService={setService} />
      : mode === 'Swipe' ? <Deck movers={pool} index={index} setIndex={setIndex} onRestart={() => setIndex(0)} /> : mode === 'Map' ? <MoverMap movers={pool} />
      : <FlatList key={`cols${n}`} numColumns={n} columnWrapperStyle={n > 1 ? { gap: 24 } : undefined} data={rows} keyExtractor={(m) => m.id} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={[{ paddingHorizontal: wide ? 32 : 20, paddingBottom: space + 20 }, column(PAGE)]}
        ListHeaderComponent={<View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 15, backgroundColor: C.fill, paddingHorizontal: 14 }}><Icon name="search" size={20} color={C.mut} /><TextInput accessibilityLabel="Search movers" value={q} onChangeText={setQ} placeholder={sv ? 'Search these movers' : 'Search by name or neighborhood'} placeholderTextColor={C.mut} clearButtonMode="while-editing" autoCorrect={false} style={{ flex: 1, fontSize: 16, color: C.ink, height: 50 }} /></View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{SORTS.map((x) => <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: x === sort }} onPress={() => setSort(x)} style={{ height: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 99, borderWidth: 1, borderColor: x === sort ? C.ink : '#D6D6D6', backgroundColor: x === sort ? C.ink : '#fff' }}><T size={15} bold color={x === sort ? '#fff' : C.ink}>{x}</T></Pressable>)}</View></View>}
        ListEmptyComponent={<T color={C.mut} style={{ textAlign: 'center', padding: 30 }}>No movers match "{q}". Try another name or neighborhood.</T>}
        renderItem={({ item: m }) => <View style={{ flex: 1 / n }}><Row m={m} /></View>} />}
  </View>;
}
