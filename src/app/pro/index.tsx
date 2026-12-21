import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { measure } from '../../lib/load';
import { api, useLive, type Job } from '../../lib/live';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { call, getSession } from '../../lib/api';
import { useEffect, useState } from 'react';
import { H, Icon, T } from '../../ui/kit';
import { niceDate, shortPlace, StatusChip } from '../../ui/form';
import { C } from '../../ui/theme';

export const JobRow = ({ j, onPress }: { j: Job; onPress: () => void }) => {
  const n = j.items ? measure(j.items).count : 0;
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
    <View style={{ width: 58, height: 62, borderRadius: 14, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }}><T size={13} bold color={C.mut}>{niceDate(j.move_date).split(',')[0]}</T><H size={24}>{j.move_date?.slice(8, 10).replace(/^0/, '')}</H></View>
    <View style={{ flex: 1, gap: 3 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{j.customer_name.split(' ')[0]}</T><StatusChip status={j.status} mover /></View>
      <T size={14} color={C.mut} numberOfLines={1}>{[shortPlace(j.pickup_address), shortPlace(j.dropoff_address)].filter(Boolean).join(' to ') || 'Addresses in the request'}</T>
      <T size={14} color={C.mut}>{n ? `${n} items` : j.home_size || 'No item list'}{j.preferred_time ? `, ${j.preferred_time}` : ''}</T></View>
    <Icon name="chev" size={20} /></Pressable>;
};
export default function Requests() {
  const { top } = useSafeAreaInsets(), { session, signOut } = useAuth(), { data, error, loading, reload } = useLive(api.jobs);
  const [photoCount, setPhotoCount] = useState<number | null>(null);
  useEffect(() => { call('/api/movers/by-email', { query: { email: getSession()?.email ?? '' } }).then((r) => setPhotoCount((r.record.fields.Photo ?? []).length)).catch(() => {}); }, []);
  const jobs = data ?? [], today = new Date().toISOString().slice(0, 10);
  const groups: [string, Job[]][] = [
    ['New requests', jobs.filter((j) => j.status === 'sent')],
    ['Waiting on the customer', jobs.filter((j) => j.status === 'offered')],
    ['Booked', jobs.filter((j) => j.status === 'booked' && j.move_date >= today)],
    ['Past and closed', jobs.filter((j) => ['declined', 'cancelled', 'completed'].includes(j.status) || (j.status === 'booked' && j.move_date < today))],
  ];
  return <ScrollView style={{ backgroundColor: '#fff' }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />} contentContainerStyle={{ paddingBottom: 30 }}>
    <View style={{ backgroundColor: C.green, paddingTop: top + 14, padding: 20 }}><T color={C.onGreen}>{session?.name || 'Your business'}</T><H size={36} color="#fff">{groups[0][1].length ? `${groups[0][1].length} new ${groups[0][1].length === 1 ? 'request' : 'requests'}` : 'Requests'}</H></View>
    {session?.accessToken === DEMO_TOKEN && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FCF0D2', paddingHorizontal: 20, paddingVertical: 12 }}><T size={14} style={{ flex: 1 }}>Sample mode. These customers aren't real, and nothing leaves your phone.</T><T size={14} bold color={C.green} onPress={async () => { await signOut(); router.replace('/welcome'); }}>Leave</T></View>}
    {photoCount !== null && photoCount < 3 && <Pressable accessibilityRole="button" onPress={() => router.push('/pro/listing')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, margin: 20, marginBottom: 0, backgroundColor: C.fill, borderRadius: 18, padding: 16 }}><Icon name="plus" /><View style={{ flex: 1 }}><T bold>Add photos of your truck and crew</T><T size={14} color={C.mut}>Customers trust movers they can see. {photoCount ? `${photoCount} of 3 added.` : 'Add 3 to get a "real photos" tag.'}</T></View><Icon name="chev" size={20} /></Pressable>}
    <View style={{ paddingHorizontal: 20 }}>
      {loading && !data ? <ActivityIndicator color={C.green} style={{ marginTop: 40 }} /> : error && !data ? <T color={C.mut} style={{ marginTop: 24 }}>{error}</T>
        : !jobs.length ? <View style={{ paddingVertical: 40, gap: 8 }}><H>No requests yet</H><T color={C.mut}>When a customer near you asks for a price, it shows up here. A complete profile with photos and pricing gets more requests.</T><T bold color={C.green} onPress={() => router.push('/pro/listing')} style={{ marginTop: 6 }}>Finish my profile</T></View>
        : groups.filter(([, g]) => g.length).map(([title, g]) => <View key={title} style={{ marginTop: 22 }}><H size={20}>{title}</H>{g.map((j) => <JobRow key={j.id} j={j} onPress={() => router.push(`/job/${j.id}`)} />)}</View>)}
    </View></ScrollView>;
}
