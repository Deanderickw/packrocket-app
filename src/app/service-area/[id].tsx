import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { loadServiceArea, sampleArea, summary, type ServiceArea } from '../../lib/serviceArea';
import { useStore } from '../../lib/store';
import { back, H, Icon, Round, T } from '../../ui/kit';
import { ServiceMap } from '../../ui/ServiceMap';
import { C } from '../../ui/theme';

// The full service area: a map you can move around, then the towns grouped by state.
export default function ServiceAreaScreen() {
  const { id, sample } = useLocalSearchParams<{ id: string; sample?: string }>(), s = useStore(), m = s.mover(id);
  const [area, setArea] = useState<ServiceArea | null>(sample && m ? sampleArea(m) : null), [err, setErr] = useState('');
  useEffect(() => { if (!sample) loadServiceArea(id).then(setArea).catch((e) => setErr(e.message)); }, [id, sample]);
  const byState = new Map<string, string[]>();
  area?.towns.forEach((t) => { const k = t.state || 'Other places they listed'; byState.set(k, [...(byState.get(k) ?? []), t.name]); });
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingBottom: 12 }}><H size={26}>Service area</H><Round icon="close" label="Close" onPress={back} /></View>
    {!area ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{err ? <T color={C.mut}>{err}</T> : <ActivityIndicator color={C.green} />}</View> : <>
      <View style={{ flex: 1, minHeight: 280 }}><ServiceMap area={area} interactive /></View>
      <ScrollView style={{ maxHeight: '45%' }} contentContainerStyle={{ padding: 20, gap: 14 }}>
        <T bold size={17}>{summary(area, m)}</T>
        {[...byState].map(([st, towns]) => <View key={st} style={{ gap: 2 }}><T size={14} bold color={C.mut}>{st}</T><T>{towns.join(', ')}</T></View>)}
        {area.longDistance && <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderColor: C.line, paddingTop: 14 }}><Icon name="truck" /><View style={{ flex: 1 }}><T bold>Long-distance moves</T><T color={C.mut}>{area.longDistanceNotes.join(', ') || 'This mover also takes out-of-state moves.'}</T></View></View>}
        <T size={13} color={C.mut}>Places come from the mover's own list. Ask them to confirm your exact address.</T>
      </ScrollView>
    </>}
  </View>;
}
