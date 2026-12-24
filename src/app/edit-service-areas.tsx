import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { editPreview, findCities, forgetServiceArea, myServiceAreas, saveServiceAreas, stateLong, type AreaEdit, type City, type MoveTypes } from '../lib/serviceArea';
import { ErrorLine } from '../ui/form';
import { back, Btn, Dock, H, Icon, Round, T, tap, useTopGap } from '../ui/kit';
import { ServicePreview } from '../ui/ServiceMap';
import { C } from '../ui/theme';

const same = (a: City, b: City) => a.name.toLowerCase() === b.name.toLowerCase() && a.state === b.state;
const TYPES: { key: keyof MoveTypes; title: string; sub: string }[] = [
  { key: 'local', title: 'Local moves', sub: 'Moves within the cities you list' },
  { key: 'longDistance', title: 'Long-distance moves', sub: 'Longer trips inside the same state' },
  { key: 'interstate', title: 'Interstate moves', sub: 'Moves from one state to another' },
];

// Where a mover works. They pick real cities from a search (so the customer map is always right),
// can serve several states, and say which kinds of moves they take. Saved to their PackRocket profile.
export default function EditServiceAreas() {
  const topGap = useTopGap(20);
  const [start, setStart] = useState<AreaEdit | null>(null), [a, setA] = useState<AreaEdit | null>(null), [loadErr, setLoadErr] = useState('');
  const [q, setQ] = useState(''), [hits, setHits] = useState<City[]>([]), [searching, setSearching] = useState(false), [note, setNote] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [saved, setSaved] = useState(false);
  useEffect(() => { myServiceAreas().then((r) => { const v = { towns: r.towns.filter((t) => t.lat != null), moveTypes: r.moveTypes }; setStart(v); setA(v); }).catch((e) => setLoadErr(e.message)); }, []);

  // Search as they type, a moment after they stop.
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => {
    setNote('');
    if (q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => {
      ctl.current?.abort(); const c = new AbortController(); ctl.current = c; setSearching(true);
      findCities(q.trim(), c.signal).then((h) => { setHits(h); setSearching(false); }).catch(() => { if (!c.signal.aborted) { setHits([]); setSearching(false); setNote("Can't search right now. Check your connection."); } });
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const dirty = !!a && !!start && JSON.stringify(a) !== JSON.stringify(start);
  const preview = useMemo(() => (a && a.towns.length ? editPreview(a) : null), [a]);
  const byState = useMemo(() => { const g = new Map<string, City[]>(); a?.towns.forEach((t) => g.set(t.state, [...(g.get(t.state) ?? []), t])); return [...g].sort(([x], [y]) => stateLong(x).localeCompare(stateLong(y))); }, [a]);
  const noType = !!a && !a.moveTypes.local && !a.moveTypes.longDistance && !a.moveTypes.interstate;

  const add = (c: City) => {
    if (!a) return;
    if (a.towns.some((t) => same(t, c))) { setNote(`${c.name}, ${c.state} is already on your list.`); return; }
    tap(); setA({ ...a, towns: [...a.towns, { name: c.name, state: c.state, lat: c.lat, lng: c.lng }] }); setQ(''); setHits([]); setSaved(false);
  };
  const remove = (c: City) => { if (!a) return; tap(); setA({ ...a, towns: a.towns.filter((t) => !same(t, c)) }); setSaved(false); };
  const setType = (k: keyof MoveTypes, v: boolean) => { if (!a) return; setA({ ...a, moveTypes: { ...a.moveTypes, [k]: v } }); setSaved(false); };
  const save = async () => {
    if (!a) return; setBusy(true); setErr('');
    try { const r = await saveServiceAreas(a); forgetServiceArea(r.moverId); setStart(a); setSaved(true); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const close = () => {
    if (!dirty) return back();
    Alert.alert('Leave without saving?', 'Your service area changes will be lost.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: back }]);
  };

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 6 }}><H size={26}>Service areas</H><Round icon="close" label="Close" onPress={close} /></View>
    {!a ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}>{loadErr ? <T color={C.mut} style={{ textAlign: 'center' }}>{loadErr}</T> : <ActivityIndicator color={C.green} />}</View> : <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30, gap: 12 }}>
        <T color={C.mut}>Customers see these places on your profile map. Add every city you take moves in.</T>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14 }}>
          <Icon name="search" size={20} color={C.mut} />
          <TextInput accessibilityLabel="Search for a city" value={q} onChangeText={setQ} placeholder="Add a city, like Daphne, AL" placeholderTextColor={C.faint} autoCorrect={false} autoCapitalize="words" returnKeyType="search" clearButtonMode="while-editing" style={{ flex: 1, fontSize: 16, color: C.ink, height: 52 }} />
          {searching && <ActivityIndicator color={C.mut} />}
        </View>
        {!!note && <T size={14} color={C.mut}>{note}</T>}
        {hits.length > 0 && <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14, overflow: 'hidden' }}>
          {hits.map((h, i) => { const have = a.towns.some((t) => same(t, h)); return <Pressable key={h.name + h.state} accessibilityRole="button" accessibilityLabel={have ? `${h.name}, ${h.stateName ?? h.state} is already added` : `Add ${h.name}, ${h.stateName ?? h.state}`} onPress={() => add(h)}
            style={({ pressed }) => ({ minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.fill : '#fff' })}>
            <View style={{ flex: 1 }}><T bold>{h.name}</T><T size={14} color={C.mut}>{h.stateName ?? stateLong(h.state)}</T></View>
            {have ? <T size={14} color={C.mut}>Added</T> : <Icon name="plus" color={C.green} />}
          </Pressable>; })}
        </View>}
        {q.trim().length >= 2 && !searching && !hits.length && !note && <T size={14} color={C.mut}>No US city matches that. Check the spelling, or add the state, like "Foley, AL".</T>}

        {preview && <ServicePreview key={a.towns.map((t) => t.name + t.state).join('|')} area={preview} height={170} />}

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}><H>Your cities</H><T color={C.mut}>{a.towns.length}</T></View>
        {!a.towns.length && <T color={C.mut}>No cities yet. Search above to add the first one.</T>}
        {byState.map(([st, towns]) => <View key={st}>
          <T size={13} bold color={C.mut} style={{ marginBottom: 2 }}>{stateLong(st)}</T>
          {towns.map((t) => <View key={t.name} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line }}>
            <T style={{ flex: 1 }}>{t.name}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${t.name}, ${stateLong(st)}`} onPress={() => remove(t)} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.mut} /></Pressable>
          </View>)}
        </View>)}

        <H style={{ marginTop: 10 }}>Kinds of moves</H>
        {TYPES.map((t) => <View key={t.key} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1 }}><T bold>{t.title}</T><T size={14} color={C.mut}>{t.sub}</T></View>
          <Switch accessibilityLabel={t.title} value={a.moveTypes[t.key]} onValueChange={(v) => setType(t.key, v)} trackColor={{ true: C.green, false: C.line }} />
        </View>)}
        {noType && <T size={14} color={C.red}>Turn on at least one kind of move.</T>}
      </ScrollView>
      <Dock><ErrorLine text={err} /><Btn title={busy ? 'Saving' : saved && !dirty ? 'Saved' : 'Save service areas'} disabled={busy || !dirty || !a.towns.length || noType} onPress={save} />
        {!a.towns.length && <T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 8 }}>Add at least one city to save.</T>}</Dock>
    </>}
  </KeyboardAvoidingView>;
}
