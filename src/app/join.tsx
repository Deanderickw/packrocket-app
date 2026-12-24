import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { paint } from '../lib/movers';
import { back, Btn, H, Icon, Round, T, Truck, useTopGap } from '../ui/kit';
import type { IconName } from '../ui/icons';
import { C } from '../ui/theme';

const STEPS: [IconName, string, string][] = [
  ['user', 'Create your mover account', 'Business name, phone and the ZIP you work from.'],
  ['truck', 'Set up your truck and photos', 'From your dashboard, whenever you are ready.'],
  ['shield', 'We look it over', 'Usually within a day. Then customers near you can find you.'],
];
// What joining as a mover means, before the separate mover registration.
export default function Join() {
  const topGap = useTopGap(16);
  const go = (mode: 'up' | 'in') => router.replace({ pathname: '/auth', params: { as: 'mover', mode } });
  return <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: topGap, gap: 16, paddingBottom: 40 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Round icon="close" label="Close" onPress={back} /></View>
    <H size={32}>Get moving jobs on PackRocket</H>
    <T color={C.mut} style={{ marginTop: -8 }}>Free to join. No subscription. Customers near you send requests, and you answer with your price.</T>
    <View style={{ alignItems: 'center', backgroundColor: C.fill, borderRadius: 14, paddingVertical: 12 }}><Truck m={paint('join', 'Your Business', '#00853E')} w={280} /></View>
    <View style={{ gap: 14 }}>{STEPS.map(([i, t, s]) => <View key={t} style={{ flexDirection: 'row', gap: 14 }}><Icon name={i} color={C.ink2} /><View style={{ flex: 1 }}><T bold>{t}</T><T size={15} color={C.mut}>{s}</T></View></View>)}</View>
    <Btn title="Create a mover account" onPress={() => go('up')} />
    <Btn kind="outline" title="I already have one" onPress={() => go('in')} />
    <T size={14} color={C.mut} style={{ textAlign: 'center' }}>Mover accounts are separate from customer accounts. Use your business email.</T>
  </ScrollView>;
}
