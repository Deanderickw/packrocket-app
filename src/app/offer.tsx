import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import { money, shortDate } from '../lib/load';
import { useStore } from '../lib/store';
import { back, Btn, Dock, Empty, H, Icon, T, Top, Truck } from '../ui/kit';
import { C } from '../ui/theme';

export default function OfferScreen() {
  const { move, mover, decline } = useStore(), m = mover(move.moverId), { width } = useWindowDimensions(), o = move.offer;
  if (!m || move.status === 'plan' || move.status === 'booked') return <Empty title="No open request" text="Ask a mover and their answer shows up here." action="Go back" onPress={back} />;
  const rows = o ? [['Day', shortDate(move.date)], ['Arrival', move.window], ['Crew', o.crew], ['Price', o.pricing === 'hourly' ? `${money(o.rate ?? 0)} an hour` : 'One fixed price'], ['Extra fees', o.fees]] : [];
  return <View style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView contentContainerStyle={{ flexGrow: 1 }}>
    <View style={{ backgroundColor: m.color }}><Top bg={m.color} /><H size={34} color={m.onColor} style={{ padding: 20 }}>{o ? `${m.name} can take your move` : 'Request sent'}</H></View>
    {!o ? <><View style={{ padding: 20, gap: 18, flex: 1 }}><T size={17}>{m.name} has your date, your list and both addresses. We'll show their answer here.</T><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Icon name="check" color={C.green} /><T bold>Request sent</T></View><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><ActivityIndicator color={C.green} /><T bold>Checking the day and the price</T></View></View><View style={{ height: 240, backgroundColor: m.tint, justifyContent: 'flex-end' }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, backgroundColor: m.color, opacity: 0.32 }} /><View style={{ marginBottom: 24 }}><Truck m={m} w={width} /></View></View></>
      : <View style={{ padding: 20 }}><View style={{ backgroundColor: C.fill, borderRadius: 20, borderTopLeftRadius: 6, padding: 16 }}><T>{o.message}</T></View><View style={{ borderTopWidth: 2, borderColor: C.ink, marginTop: 22 }}>{rows.map(([k, v]) => <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 13, borderBottomWidth: 1, borderColor: C.line }}><T color={C.mut}>{k}</T><T bold style={{ flex: 1, textAlign: 'right' }}>{v}</T></View>)}<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}><T bold>{o.hours ? `About ${o.hours} hours` : 'Fixed price'}</T><H size={34}>{money(o.total)}</H></View></View></View>}
  </ScrollView>{o && <Dock><View style={{ flexDirection: 'row', gap: 10 }}><Btn kind="soft" title="Decline" style={{ flex: 1 }} onPress={() => { decline(); back(); }} /><Btn title="Accept these terms" style={{ flex: 2 }} onPress={() => router.push('/pay')} /></View></Dock>}</View>;
}
