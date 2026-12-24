import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { call, getSession } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { api, more, useLive } from '../../lib/live';
import { shortDate } from '../../lib/load';
import { fromApi } from '../../lib/movers';
import type { Mover } from '../../lib/types';
import { H, Round, T, Truck } from '../../ui/kit';
import { Group, Row } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

const STATUS: Record<string, [string, string]> = { live: ['Live on PackRocket', C.green], in_review: ['In review', '#B26A00'], not_approved: ['Not approved', C.red] };
const today = () => new Date().toLocaleDateString('en-CA');

// The mover's own tab: how the business is doing, and every place to manage it.
// Settings (and Sign out) are one tap away even if nothing else here loads.
export default function MyBusiness() {
  const { top } = useSafeAreaInsets(), a = useAuth(), email = getSession()?.email ?? '';
  const [me, setMe] = useState<Mover | null>(null);
  useFocusEffect(useCallback(() => { call('/api/movers/by-email', { query: { email } }).then((r) => setMe(fromApi(r.record))).catch(() => {}); }, [email]));
  const stats = useLive(() => more.stats('month'), 60000, true, 'stats.month'), jobs = useLive(api.jobs, 30000, true, 'jobs');
  const next = (jobs.data ?? []).filter((j) => j.status === 'booked' && j.move_date >= today()).sort((x, y) => x.move_date.localeCompare(y.move_date))[0];
  const fresh = (jobs.data ?? []).filter((j) => j.status === 'sent').length;
  const st = STATUS[a.account?.mover?.status ?? ''] ?? null, name = me?.name || a.account?.mover?.business || a.session?.name || 'Your business';
  const n = stats.data;
  const Num = ({ v, label }: { v: string; label: string }) => <View style={{ flex: 1, gap: 2 }}><H size={26}>{v}</H><T size={13} color={C.mut}>{label}</T></View>;
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 32, gap: 24 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><H size={30} numberOfLines={1}>{name}</H>{st && <T size={14} bold color={st[1]}>{st[0]}</T>}</View>
      <Round icon="gear" label="Settings" onPress={() => router.push('/account')} />
    </View>
    {me && <View style={{ backgroundColor: me.tint, borderRadius: 20, alignItems: 'center', paddingVertical: 14 }}><Truck m={me} w={240} /></View>}

    <View style={{ gap: 10 }}>
      <T size={14} bold color={C.mut}>This month</T>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Num v={n ? String(n.requests) : '–'} label="Requests" />
        <Num v={n ? String(n.booked) : '–'} label="Booked" />
        <Num v={n ? String(n.upcoming) : '–'} label="Upcoming moves" />
      </View>
      {next ? <T size={15} color={C.mut}>Next move: {shortDate(next.move_date)}{next.offer_window ? `, ${next.offer_window}` : ''} with {next.customer_name.split(' ')[0]}</T>
        : jobs.data ? <T size={15} color={C.mut}>No booked moves coming up yet.</T> : null}
    </View>

    <Group title="Your business">
      <Row icon="cal" title="Calendar" sub={fresh ? `${fresh} new ${fresh === 1 ? 'request' : 'requests'} waiting` : 'Booked moves, requests and days off'} onPress={() => router.push('/business/calendar')} />
      <Row icon="chart" title="Performance" sub="Requests, bookings, response time, reviews" onPress={() => router.push('/business/performance')} />
      <Row icon="clock" title="Booking history" sub="Upcoming, completed and cancelled moves" onPress={() => router.push('/business/history')} />
    </Group>
    <Group title="Your profile">
      <Row icon="pencil" title="Edit public profile" sub="Truck, business name, photos" onPress={() => router.push('/business/edit')} />
      <Row icon="truck" title="Services offered" onPress={() => router.push('/edit-services')} />
      <Row icon="map" title="Service areas" onPress={() => router.push('/edit-service-areas')} />
      <Row icon="card" title="Pricing and insurance" sub="In Edit public profile" onPress={() => router.push('/business/edit')} />
      <Row icon="user" title="Preview as customers see you" onPress={() => router.push('/mover/me')} />
    </Group>
    <Group title="Account">
      <Row icon="gear" title="Settings" sub="Notifications, password, sign out" onPress={() => router.push('/account')} />
    </Group>
  </ScrollView>;
}
