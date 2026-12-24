import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { api, useLive, type Job } from '../../lib/live';
import { shortDate } from '../../lib/load';
import { ErrorLine, StatusChip } from '../../ui/form';
import { Icon, T } from '../../ui/kit';
import { Chips, Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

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
export default function History() {
  const live = useLive(api.jobs, 30000, true, 'jobs'), [view, setView] = useState<(typeof VIEWS)[number]>('Upcoming'), [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const rows = (live.data ?? []).filter(pick[view])
    .filter((j) => !term || [j.customer_name, j.pickup_address, j.dropoff_address, j.move_date, shortDate(j.move_date)].some((x) => String(x ?? '').toLowerCase().includes(term)))
    .sort((a, b) => view === 'Upcoming' ? a.move_date.localeCompare(b.move_date) : b.move_date.localeCompare(a.move_date));
  return <Screen title="Booking history">
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: 14, backgroundColor: C.fill, paddingHorizontal: 14 }}>
      <Icon name="search" size={18} color={C.mut} />
      <TextInput accessibilityLabel="Search history" value={q} onChangeText={setQ} placeholder="Customer, address or date" placeholderTextColor={C.mut} style={{ flex: 1, fontSize: 16, color: C.ink }} />
    </View>
    <Chips options={VIEWS} value={view} onChange={setView} />
    <ErrorLine text={live.error} />
    <Group>
      {rows.map((j) => <Row key={j.id} title={j.customer_name} sub={`${shortDate(j.move_date)} · ${price(j)}`} right={<StatusChip status={j.status} mover />} onPress={() => router.push(`/job/${j.id}`)} />)}
      {live.data && !rows.length && <Row title={term ? 'Nothing matches your search' : `No ${view.toLowerCase()} ${view === 'Requests' ? '' : 'moves '}yet`} />}
    </Group>
  </Screen>;
}
