import { useTabSpace } from '../../ui/TabBar';
import { enablePush, pushStatus } from '../../lib/push';
import { router, useFocusEffect } from 'expo-router';
import { SUPPORT_EMAIL } from '../../lib/links';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { measure } from '../../lib/load';
import { api, useLive, type Job } from '../../lib/live';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { call, getSession } from '../../lib/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import { H, Icon, T } from '../../ui/kit';
import { niceDate, shortPlace, StatusChip } from '../../ui/form';
import { C } from '../../ui/theme';

export const JobRow = ({ j, onPress }: { j: Job; onPress: () => void }) => {
  const n = j.items ? measure(j.items).count : 0;
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
    <View style={{ width: 58, height: 62, borderRadius: 14, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }}><T size={13} bold color={C.mut}>{niceDate(j.move_date).split(',')[0]}</T><H size={24}>{j.move_date?.slice(8, 10).replace(/^0/, '')}</H></View>
    <View style={{ flex: 1, gap: 3 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>{j.status === 'sent' && !j.mover_seen_at && <View accessibilityLabel="New" style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#D93025' }} />}<T bold={j.status === 'sent' && !j.mover_seen_at} numberOfLines={1} style={{ flexShrink: 1 }}>{j.customer_name.split(' ')[0]}</T></View><StatusChip status={j.status} mover /></View>
      <T size={14} color={C.mut} numberOfLines={1}>{[shortPlace(j.pickup_address), shortPlace(j.dropoff_address)].filter(Boolean).join(' to ') || 'Addresses in the request'}</T>
      <T size={14} color={C.mut}>{n ? `${n} items` : j.home_size || 'No item list'}{j.preferred_time ? `, ${j.preferred_time}` : ''}</T></View>
    <Icon name="chev" size={20} /></Pressable>;
};
// What's left before a profile is ready. Each step opens the profile editor.
function Checklist({ f }: { f: Record<string, any> }) {
  const photos = (f.Photo ?? []).length;
  const steps: [string, boolean][] = [
    ['Pick your truck look', !!(f['Truck Font'] || f['Truck Color'])],
    [photos >= 3 ? 'Photos added' : `Add 3 photos of your truck and crew (${photos} of 3)`, photos >= 3],
    ['Set how you price', !!(f['Hourly Rate'] || f['Starting price'] || f['Pricing Type'] === 'custom')],
    ['Pick the services you offer', Array.isArray(f['Service IDs']) && f['Service IDs'].length > 0],
    ['Choose what to show about insurance', !!f.Insurance],
    ['Tell customers about your crew', !!String(f.Description ?? '').trim()],
  ];
  const done = steps.filter((x) => x[1]).length;
  if (done === steps.length) return null;
  return <Pressable accessibilityRole="button" onPress={() => router.push('/pro/listing')} style={{ marginHorizontal: 20, marginTop: 20, paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line, gap: 10 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T bold>Finish your profile</T><T bold color={C.green}>{done} of {steps.length}</T></View>
    <View style={{ height: 8, borderRadius: 8, backgroundColor: '#DCE5DF', overflow: 'hidden' }}><View style={{ width: `${(done / steps.length) * 100}%`, height: 8, backgroundColor: C.green }} /></View>
    {steps.map(([t, ok]) => <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 22, height: 22, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? C.green : '#fff', borderWidth: ok ? 0 : 1.5, borderColor: '#BCCBC2' }}>{ok && <Icon name="check" size={13} color="#fff" />}</View><T size={15} color={ok ? C.mut : C.ink} style={{ flex: 1, textDecorationLine: ok ? 'line-through' : 'none' }}>{t}</T></View>)}
    <T size={14} color={C.mut}>Complete profiles get more requests. 3+ photos earn a "real photos" tag.</T>
  </Pressable>;
}
export default function Requests() {
  const { top } = useSafeAreaInsets(), { session, signOut, account, refresh } = useAuth(), { data, error, loading, reload } = useLive(api.jobs);
  const [fields, setFields] = useState<Record<string, any> | null>(null), sample = session?.accessToken === DEMO_TOKEN;
  useFocusEffect(useCallback(() => { call('/api/movers/by-email', { query: { email: getSession()?.email ?? '' } }).then((r) => setFields(r.record.fields)).catch(() => {}); if (!sample) refresh().catch(() => {}); }, [sample])); // eslint-disable-line react-hooks/exhaustive-deps
  const status = sample ? 'live' : account?.mover?.status;
  // Movers hear about new requests and bookings by push. Ask on this screen, once, with a reason.
  const [pushAsk, setPushAsk] = useState(false);
  useEffect(() => { if (!sample) pushStatus().then((st) => setPushAsk(st === 'undetermined')).catch(() => {}); }, [sample]);
  // In-app messages from PackRocket, like "You're approved!". Shown until dismissed.
  const reloadNotes = useRef(() => {});
  const [notes, setNotes] = useState<{ id: string; kind: string; title: string; body: string; read_at: string | null }[]>([]);
  useFocusEffect(useCallback(() => { if (!sample) call<{ notifications: typeof notes }>('/api/notifications').then((r) => setNotes(r.notifications ?? [])).catch(() => {}); }, [sample])); // eslint-disable-line react-hooks/exhaustive-deps
  // At most one approval message and one "new request" message, newest first.
  const approved = [...notes.filter((n) => n.kind === 'mover_approved' && !n.read_at).slice(0, 1), ...notes.filter((n) => n.kind === 'new_request' && !n.read_at).slice(0, 1)];
  // Opening the Requests tab shows the requests themselves, so "new request" messages older than the list count as seen.
  useEffect(() => { reloadNotes.current = () => { if (!sample) call<{ notifications: typeof notes }>('/api/notifications').then((r) => setNotes(r.notifications ?? [])).catch(() => {}); }; });
  useEffect(() => { const t = setInterval(() => reloadNotes.current(), 30000); return () => clearInterval(t); }, []);
  const dismiss = (nid: string) => { setNotes((l) => l.map((n) => n.id === nid ? { ...n, read_at: new Date().toISOString() } : n)); call('/api/notifications/read', { body: { ids: [nid] } }).catch(() => {}); };
  const jobs = data ?? [], today = new Date().toLocaleDateString('en-CA'), space = useTabSpace();
  const groups: [string, Job[]][] = [
    ['New requests', jobs.filter((j) => j.status === 'sent')],
    ['Waiting on the customer', jobs.filter((j) => j.status === 'offered')],
    ['Booked', jobs.filter((j) => j.status === 'booked' && j.move_date >= today)],
    ['Past and closed', jobs.filter((j) => ['declined', 'cancelled', 'completed'].includes(j.status) || (j.status === 'booked' && j.move_date < today))],
  ];
  return <ScrollView style={{ backgroundColor: '#fff' }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />} contentContainerStyle={{ paddingBottom: space + 30 }}>
    <View style={{ backgroundColor: C.green, paddingTop: top + 14, padding: 20 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><T color={C.onGreen} numberOfLines={1} style={{ flex: 1 }}>{session?.name || 'Your business'}</T></View><H size={36} color="#fff">{groups[0][1].length ? `${groups[0][1].length} new ${groups[0][1].length === 1 ? 'request' : 'requests'}` : 'Requests'}</H></View>
    {session?.accessToken === DEMO_TOKEN && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FCF0D2', paddingHorizontal: 20, paddingVertical: 12 }}><T size={14} style={{ flex: 1 }}>Sample mode. These customers aren't real, and nothing leaves your phone.</T><T size={14} bold color={C.green} onPress={async () => { await signOut(); router.replace('/'); }}>Leave</T></View>}
    {pushAsk && <View style={{ marginHorizontal: 20, marginTop: 20, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.border, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="bell" color={C.green} /><View style={{ flex: 1, gap: 2 }}><T bold>Get notified about new requests</T><T size={14} color={C.mut}>We'll let you know the moment a customer sends a request, messages you or books you.</T></View></View>
      <View style={{ flexDirection: 'row', gap: 10 }}><Pressable accessibilityRole="button" onPress={async () => { await enablePush(true); setPushAsk(false); }} style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><T bold color="#fff">Turn on notifications</T></Pressable><Pressable accessibilityRole="button" onPress={() => setPushAsk(false)} style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center' }}><T bold color={C.mut}>Not now</T></Pressable></View>
    </View>}
    {approved.map((n) => <Pressable key={n.id} accessibilityLiveRegion="polite" accessibilityRole="button" onPress={() => { const first = jobs.find((j) => j.status === 'sent' && !j.mover_seen_at) ?? jobs.find((j) => j.status === 'sent'); dismiss(n.id); if (n.kind === 'new_request' && first) router.push(`/job/${first.id}`); }} style={{ marginHorizontal: 20, marginTop: 20, padding: 14, borderRadius: 14, borderWidth: 2, borderColor: C.green, flexDirection: 'row', gap: 12 }}>
      <Icon name={n.kind === 'new_request' ? 'truck' : 'check'} color={C.green} /><View style={{ flex: 1, gap: 2 }}><T bold>{n.title}</T><T size={14}>{n.body}</T></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => dismiss(n.id)} hitSlop={8} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.mut} /></Pressable></Pressable>)}
    {status && status !== 'live' && <View style={{ marginHorizontal: 20, marginTop: 20, paddingLeft: 12, borderLeftWidth: 3, borderColor: status === 'in_review' ? '#D99A2B' : C.red, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: status === 'in_review' ? '#D99A2B' : C.red }} /><T bold>{status === 'in_review' ? 'Pending approval' : "Your profile isn't listed"}</T></View>
      <T size={14}>{status === 'in_review' ? "We're looking over your business, usually within a day. Customers can't see you yet. Finish your profile in the meantime, and we'll let you know here and by email when you're approved." : `Questions? Email ${SUPPORT_EMAIL}.`}</T></View>}
    {fields && <Checklist f={fields} />}
    <View style={{ paddingHorizontal: 20 }}>
      {loading && !data ? <ActivityIndicator color={C.green} style={{ marginTop: 40 }} /> : error && !data ? <T color={C.mut} style={{ marginTop: 24 }}>{error}</T>
        : !jobs.length ? <View style={{ paddingVertical: 40, gap: 8 }}><H>No requests yet</H><T color={C.mut}>When a customer near you asks for a price, it shows up here. A complete profile with photos and pricing gets more requests.</T><T bold color={C.green} onPress={() => router.push('/pro/listing')} style={{ marginTop: 6 }}>Finish my profile</T></View>
        : groups.filter(([, g]) => g.length).map(([title, g]) => <View key={title} style={{ marginTop: 22 }}><H size={20}>{title}</H>{g.map((j) => <JobRow key={j.id} j={j} onPress={() => router.push(`/job/${j.id}`)} />)}</View>)}
    </View></ScrollView>;
}
