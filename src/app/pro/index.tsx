import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { api, more, useLive, type Job } from '../../lib/live';
import { shortDate } from '../../lib/load';
import { Donut, MonthBars } from '../../ui/Charts';
import { ErrorLine } from '../../ui/form';
import { H, T } from '../../ui/kit';
import { Chips, Row } from '../../ui/settingsKit';
import { useTabSpace } from '../../ui/TabBar';
import { C } from '../../ui/theme';
import { column, PAGE, useLayout } from '../../lib/layout';
import { Grid } from '../../ui/Grid';

const RANGES = ['This month', 'Last month', '90 days', 'All time'] as const;
const KEY: Record<(typeof RANGES)[number], string> = { 'This month': 'month', 'Last month': 'last_month', '90 days': '90d', 'All time': 'all' };
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const mins = (m: number | null) => m == null ? '–' : m < 60 ? `${Math.round(m)} min` : m < 48 * 60 ? `${(m / 60).toFixed(m < 600 ? 1 : 0)} hr` : `${Math.round(m / 1440)} days`;
const first = (n: string) => (n || 'A customer').split(' ')[0];
const what = (j: Job) => ({ sent: `${first(j.customer_name)} sent a request`, offered: `You sent ${first(j.customer_name)} a price`, booked: `${first(j.customer_name)} hired you`, declined: `You declined ${first(j.customer_name)}`, cancelled: `${first(j.customer_name)} cancelled`, completed: `${first(j.customer_name)}'s move is done` } as Record<string, string>)[j.status] ?? first(j.customer_name);

// The mover's Home: how the business is doing, from their own requests, bookings and reviews.
export default function Home() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), a = useAuth(), { wide } = useLayout();
  const [range, setRange] = useState<(typeof RANGES)[number]>('This month');
  const stats = useLive(() => more.stats(KEY[range]), 60000, true, `stats.${KEY[range]}`), jobs = useLive(api.jobs, 30000, true, 'jobs'), s = stats.data;
  const today = new Date().toLocaleDateString('en-CA');
  const next = (jobs.data ?? []).filter((j) => j.status === 'booked' && j.move_date >= today).sort((x, y) => x.move_date.localeCompare(y.move_date))[0];
  const recent = [...(jobs.data ?? [])].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at))).slice(0, 4);
  const name = a.account?.mover?.business || a.session?.name || 'there';
  const Stat = ({ v, label }: { v: string; label: string }) => <View style={{ width: wide ? '25%' : '50%', paddingVertical: 12, paddingRight: 12, borderBottomWidth: 1, borderColor: C.line }}><H size={24}>{v}</H><T size={13} color={C.mut}>{label}</T></View>;
  const empty = s && s.requests === 0 && s.reviews === 0;
  return <ScrollView style={{ backgroundColor: '#fff' }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => { stats.reload(); jobs.reload(); }} />} contentContainerStyle={[{ paddingTop: top + 8, paddingHorizontal: wide ? 32 : 20, paddingBottom: space + 28, gap: 22 }, column(PAGE)]}>
    <View><T color={C.mut}>Welcome back</T><H size={30} numberOfLines={2}>{name}</H></View>

    <View style={{ gap: 4 }}>
      <T size={14} bold color={C.mut}>Next move</T>
      {next ? <Row title={`${shortDate(next.move_date)}${next.offer_window ? `, ${next.offer_window}` : ''}`} sub={`${next.customer_name}${next.offer_total ? ` · ${money(Number(next.offer_total))}` : ''}`} onPress={() => router.push(`/job/${next.id}`)} />
        : <T color={C.mut}>{jobs.data ? 'No hired moves coming up. A move shows here once a customer hires you.' : ' '}</T>}
    </View>

    <Chips options={RANGES} value={range} onChange={setRange} />
    <ErrorLine text={stats.error} />
    {empty ? <View style={{ gap: 6 }}><H size={20}>Nothing to show yet</H><T color={C.mut}>{range === 'All time' ? 'Your numbers start with your first request. A complete profile and clear service areas help customers find you.' : 'No requests in this period. Try All time.'}</T></View>
    : s && <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderColor: C.line }}>
        <Stat v={String(s.requests)} label="Moving requests" />
        <Stat v={String(s.booked)} label="Hired moves" />
        <Stat v={String(s.upcoming)} label="Upcoming moves" />
        <Stat v={String(s.completed)} label="Completed moves" />
        <Stat v={String(s.cancelled)} label="Cancelled" />
        <Stat v={s.conversion == null ? '–' : `${Math.round(s.conversion * 100)}%`} label="Requests that hired you" />
        <Stat v={mins(s.responseMinutes)} label="Average time to answer" />
        <Stat v={s.rating == null ? '–' : `${s.rating.toFixed(1)} ★`} label={`Rating, ${s.reviews} ${s.reviews === 1 ? 'review' : 'reviews'}`} />
      </View>
      <View style={{ gap: 2 }}><H size={24}>{money(s.agreedValue)}</H><T size={13} color={C.mut}>Agreed price of completed moves. This is what you and your customers settled on; PackRocket doesn't collect it, so it isn't counted as money received.</T></View>
      {/* iPad: the three charts sit side by side. */}
      <Grid min={280} max={3} gap={28} rowGap={22}>
      <View style={{ gap: 8 }}><H size={18}>Completed moves by month</H><MonthBars data={s.monthly} a="completed" aLabel="completed" /></View>
      <View style={{ gap: 8 }}><H size={18}>Requests and hires by month</H><MonthBars data={s.monthly} a="requests" b="booked" aLabel="Requests" bLabel="Hired" /></View>
      <View style={{ gap: 10 }}><H size={18}>How requests ended</H><Donut parts={[
        { label: 'Hired', n: s.booked, color: C.green },
        { label: 'Still open', n: s.open, color: '#D98E04' },
        { label: 'Declined', n: s.declined, color: C.night2 },
        { label: 'Cancelled', n: s.cancelled, color: C.red },
      ]} /></View>
      </Grid>
    </>}

    {recent.length > 0 && <View style={{ gap: 4 }}><T size={14} bold color={C.mut}>Recent activity</T>
      {recent.map((j) => <Row key={j.id} title={what(j)} sub={`Move ${shortDate(j.move_date)} · ${new Date(j.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`} onPress={() => router.push(`/job/${j.id}`)} />)}
    </View>}
  </ScrollView>;
}
