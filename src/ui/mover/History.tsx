import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { api, more, useLive, type Job } from '../../lib/live';
import { confirmRemove, SwipeRow } from '../SwipeRow';
import { shortDate } from '../../lib/load';
import { ErrorLine, StatusChip } from '../form';
import { Icon, T } from '../kit';
import { Chips, Group, Row } from '../settingsKit';
import { C } from '../theme';

const VIEWS = ['Upcoming', 'Completed', 'Cancelled', 'Requests'] as const;
const today = () => new Date().toLocaleDateString('en-CA');
const pick: Record<(typeof VIEWS)[number], (j: Job) => boolean> = {
  Upcoming: (j) => j.status === 'booked' && j.move_date >= today(),
  Completed: (j) => (j.status === 'booked' || j.status === 'completed') && j.move_date < today(),
  Cancelled: (j) => j.status === 'cancelled',
  Requests: (j) => j.status === 'sent' || j.status === 'offered' || j.status === 'declined',
};
const price = (j: Job) => (j.offer_total ? `$${Math.round(Number(j.offer_total)).toLocaleString('en-US')}` : 'No price yet');

// Every move and request, searchable by customer, address or date.
export function MoverHistory() {
  const live = useLive(api.jobs, 30000, true, 'jobs'), [view, setView] = useState<(typeof VIEWS)[number]>('Upcoming'), [q, setQ] = useState('');
  const term = q.trim().toLowerCase(), [gone, setGone] = useState<string[]>([]), [err, setErr] = useState('');
  // Finished, declined or cancelled moves can come off this list. The customer and PackRocket keep their records.
  const removable = (j: Job) => ['cancelled', 'declined', 'completed'].includes(j.status) || (j.status === 'booked' && j.move_date < today());
  const remove = (j: Job) => confirmRemove('Remove from your history?', `${j.customer_name}'s move comes off your history. They keep their record, and PackRocket keeps the booking for support.`, async () => {
    setErr(''); setGone((g) => [...g, j.id]);
    try { await more.threadState(j.id, 'remove_history'); await live.reload(); } catch (e: any) { setErr(e.message); setGone((g) => g.filter((x) => x !== j.id)); }
  });
  const rows = (live.data ?? []).filter((j) => !gone.includes(j.id)).filter(pick[view])
    .filter((j) => !term || [j.customer_name, j.pickup_address, j.dropoff_address, j.move_date, shortDate(j.move_date)].some((x) => String(x ?? '').toLowerCase().includes(term)))
    .sort((a, b) => view === 'Upcoming' ? a.move_date.localeCompare(b.move_date) : b.move_date.localeCompare(a.move_date));
  return <View style={{ gap: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: 14, backgroundColor: C.fill, paddingHorizontal: 14 }}>
      <Icon name="search" size={18} color={C.mut} />
      <TextInput accessibilityLabel="Search history" value={q} onChangeText={setQ} placeholder="Customer, address or date" placeholderTextColor={C.mut} style={{ flex: 1, fontSize: 16, color: C.ink }} />
    </View>
    <Chips options={VIEWS} value={view} onChange={setView} />
    <ErrorLine text={err || live.error} />
    <Group>
      {rows.map((j) => <SwipeRow key={j.id} title={j.customer_name} onPress={() => router.push(`/job/${j.id}`)} actions={removable(j) ? [{ label: 'Remove', color: C.red, onPress: () => remove(j) }] : []}><Row title={j.customer_name} sub={`${shortDate(j.move_date)} · ${price(j)}`} right={<StatusChip status={j.status} mover />} /></SwipeRow>)}
      {live.data && !rows.length && <Row title={term ? 'Nothing matches your search' : `No ${view.toLowerCase()} ${view === 'Requests' ? '' : 'moves '}yet`} />}
    </Group>
  </View>;
}
