import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, useLive } from '../../lib/live';
import { H, Icon, T } from '../../ui/kit';
import { JobRow } from './index';
import { C } from '../../ui/theme';

export default function Chats() {
  const { top } = useSafeAreaInsets(), { data } = useLive(api.jobs), booked = (data ?? []).filter((j) => j.status === 'booked');
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 28 }}><H size={34}>Messages</H>
    {booked.map((j) => <JobRow key={j.id} j={j} onPress={() => router.push({ pathname: '/thread', params: { lead: j.id } })} />)}
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 20, backgroundColor: C.fill, borderRadius: 18, padding: 16 }}><Icon name="lock" /><T size={15} style={{ flex: 1 }}>Chat opens once a customer books you. Until then, answer requests with your price from the Requests tab.</T></View>
  </ScrollView>;
}
