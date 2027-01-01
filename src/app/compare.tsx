import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { estimate, measure } from '../lib/load';
import { useStore } from '../lib/store';
import { back, Btn, Empty, H, Round, T, useTopGap } from '../ui/kit';
import { C } from '../ui/theme';

export default function Compare() {
  const topGap = useTopGap(22);
  const s = useStore(), rows = s.kept.map((k) => s.mover(k)).filter((m) => !!m), n = measure(s.move.items, s.move.other).count, price = (m: (typeof rows)[number]) => estimate(m, s.move.items, s.move.other).total ?? m.from ?? 0, max = Math.max(1, ...rows.map(price)) * 1.12;
  if (!rows.length) return <Empty title="Your shortlist is empty" text="Swipe right on a mover to keep them here." action="Close" onPress={back} />;
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: topGap }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><H size={30} style={{ flex: 1 }}>Same load, side by side</H><Round icon="close" label="Close" onPress={back} /></View><T color={C.mut} style={{ marginTop: 6 }}>{n ? `Compared for your ${n} items.` : 'Add your items to compare full totals.'}</T>
    {rows.map((m) => { const e = estimate(m, s.move.items, s.move.other), p = price(m); return <View key={m.id} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{m.name}</T><H size={24}>{e.label}</H></View>{p > 0 && <View style={{ height: 34, borderRadius: 9, backgroundColor: C.fill, overflow: 'hidden', marginTop: 9 }}><View style={{ height: 34, width: `${(p / max) * 100}%`, backgroundColor: m.color, borderRadius: 9 }} /></View>}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 }}><View style={{ flex: 1 }}><T size={14} color={C.mut}>{e.line}</T><T size={14} color={C.mut}>{m.rating ? `Rated ${m.rating.toFixed(1)}` : 'No rating yet'}</T></View><Round icon="close" label={`Remove ${m.name}`} bg="#fff" onPress={() => s.keep(m.id)} /><Btn title="View" style={{ height: 44, paddingHorizontal: 20 }} onPress={() => { back(); router.push(`/mover/${m.id}`); }} /></View></View>; })}</ScrollView>;
}
