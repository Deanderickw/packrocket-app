import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { api, more, useLive, type Job } from '../../lib/live';
import { shortDate } from '../../lib/load';
import { ErrorLine, StatusChip } from '../form';
import { H, Round, T, tap } from '../kit';
import { Group, Row, Toggle } from '../settingsKit';
import { C } from '../theme';
import { useLayout } from '../../lib/layout';

const iso = (d: Date) => d.toLocaleDateString('en-CA');
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const where = (j: Job) => (j.pickup_address ?? '').split(',').slice(0, 2).join(',').replace(/\s*\(.*\)$/, '');

// Booked moves (paid) on a month calendar, open requests kept apart, days off, and how many
// moves the business can run in a day. Customers can't pick a day off or a full day.
export function MoverCalendar() {
  const { wide } = useLayout();
  const jobs = useLive(api.jobs, 30000, true, 'jobs'), av = useLive(more.availability, 60000, true, 'availability');
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); return d; }), [picked, setPicked] = useState(iso(new Date())), [err, setErr] = useState('');
  const today = iso(new Date());
  const booked = (jobs.data ?? []).filter((j) => j.status === 'booked'), pending = (jobs.data ?? []).filter((j) => (j.status === 'sent' || j.status === 'offered') && j.move_date >= today);
  // Taps change these at once; the saves follow in the background, one at a time per day, so flipping
  // back and forth never waits on the network or lands out of order.
  const [offNow, setOffNow] = useState<Record<string, boolean>>({}), [capNow, setCapNow] = useState<number | null>(null);
  const queue = useRef<Record<string, Promise<void>>>({}), want = useRef<Record<string, boolean>>({}), capSeq = useRef(0);
  const saved = new Set(av.data?.unavailable ?? []);
  const off = new Set([...saved].filter((d) => offNow[d] !== false)); for (const [d, v] of Object.entries(offNow)) if (v) off.add(d);
  const cap = capNow ?? av.data?.capacity ?? 1;
  const cells = useMemo(() => {
    const first = new Date(month), lead = first.getDay(), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...[...Array(days)].map((_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1)))];
  }, [month]);
  const onDay = (d: string) => booked.filter((j) => j.move_date === d);
  const shift = (n: number) => { tap(); setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1)); };
  const setOff = (day: string, v: boolean) => {
    setErr(''); tap(); want.current[day] = v; setOffNow((o) => ({ ...o, [day]: v }));
    queue.current[day] = (queue.current[day] ?? Promise.resolve()).then(async () => {
      if (want.current[day] !== v) return; // a later tap already replaced this one
      try { await more.setDayOff(day, v); } catch (e: any) { setErr(e.message); setOffNow((o) => { const n = { ...o }; delete n[day]; return n; }); return; }
      if (want.current[day] === v) { await av.reload().catch(() => {}); setOffNow((o) => { const n = { ...o }; delete n[day]; return n; }); }
    });
  };
  const setCap = (n: number) => {
    if (n < 1 || n > 20) return; setErr(''); setCapNow(n); const seq = ++capSeq.current;
    setTimeout(async () => { // wait for the taps to stop, then save the last number once
      if (seq !== capSeq.current) return;
      try { await more.setCapacity(n); await av.reload(); } catch (e: any) { setErr(e.message); }
      if (seq === capSeq.current) setCapNow(null);
    }, 450);
  };
  const dayJobs = onDay(picked), dayPending = pending.filter((j) => j.move_date === picked);
  const upcoming = booked.filter((j) => j.move_date >= today).sort((a, b) => a.move_date.localeCompare(b.move_date));
  const JobLine = ({ j }: { j: Job }) => <Row title={`${j.customer_name}`} sub={`${shortDate(j.move_date)}${j.offer_window || j.preferred_time ? ` · ${j.offer_window || j.preferred_time}` : ''}${where(j) ? ` · ${where(j)}` : ''}`} right={<StatusChip status={j.status} mover />} onPress={() => router.push(`/job/${j.id}`)} />;
  // iPad: the month on the left, the picked day and the lists beside it.
  return <View style={wide ? { flexDirection: 'row', gap: 40, alignItems: 'flex-start' } : { gap: 22 }}>
    <View style={{ gap: 10, flex: wide ? 1 : undefined }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Round icon="back" label="Previous month" onPress={() => shift(-1)} size={38} />
        <H size={20} style={{ flex: 1, textAlign: 'center' }}>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</H>
        <View style={{ transform: [{ scaleX: -1 }] }}><Round icon="back" label="Next month" onPress={() => shift(1)} size={38} /></View>
      </View>
      <View style={{ flexDirection: 'row' }}>{DOW.map((d, i) => <T key={i} size={12} bold color={C.mut} style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, height: 48 }} />;
          const n = onDay(d).length, ask = pending.some((j) => j.move_date === d), isOff = off.has(d), sel = d === picked, past = d < today;
          return <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={`${new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${n ? `, ${n} hired` : ''}${ask ? ', open request' : ''}${isOff ? ', unavailable' : ''}`} onPress={() => { tap(); setPicked(d); }} style={{ width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? C.ink : n ? C.green : 'transparent', borderWidth: d === today && !sel ? 1.5 : 0, borderColor: C.green }}>
              <T size={15} bold={!!n || sel} color={sel || n ? '#fff' : isOff || past ? '#A8A8A8' : C.ink} style={isOff ? { textDecorationLine: 'line-through' } : undefined}>{Number(d.slice(8))}</T>
            </View>
            {ask && <View style={{ position: 'absolute', bottom: 2, width: 5, height: 5, borderRadius: 3, backgroundColor: '#D98E04' }} />}
          </Pressable>;
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.green }} /><T size={13} color={C.mut}>Hired</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#D98E04' }} /><T size={13} color={C.mut}>Open request</T></View>
        <T size={13} color={C.mut} style={{ textDecorationLine: 'line-through' }}>Day off</T>
      </View>
    </View>

    <View style={{ gap: 22, flex: wide ? 1 : undefined }}>
    <Group title={new Date(picked + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}>
      {dayJobs.map((j) => <JobLine key={j.id} j={j} />)}
      {dayPending.map((j) => <JobLine key={j.id} j={j} />)}
      {!dayJobs.length && !dayPending.length && <Row title="Nothing scheduled" />}
      {dayJobs.length > cap && <Row title="Scheduling conflict" sub={`${dayJobs.length} hired moves, but you set ${cap} ${cap === 1 ? 'move' : 'moves'} a day. Message a customer or raise your daily limit.`} right={<T bold color={C.red}>!</T>} />}
      {picked >= today && <Row title="Available this day" sub={off.has(picked) ? "Customers can't pick this day" : dayJobs.length >= cap ? 'Full: your crews are busy' : 'Customers can request this day'} right={<Toggle label="Available this day" value={!off.has(picked)} onChange={(v) => setOff(picked, !v)} />} />}
    </Group>
    <ErrorLine text={err} />

    <Group title="Moves you can run in one day" note="When a day has this many hired moves, customers can't pick it.">
      <Row title={`${cap} ${cap === 1 ? 'move' : 'moves'} a day`} right={<View style={{ flexDirection: 'row', gap: 8 }}><Round icon="minus" label="One fewer" size={38} onPress={() => setCap(cap - 1)} /><Round icon="plus" label="One more" size={38} onPress={() => setCap(cap + 1)} /></View>} />
    </Group>

    <Group title="Upcoming moves">
      {upcoming.length ? upcoming.map((j) => <JobLine key={j.id} j={j} />) : <Row title={jobs.data ? 'No hired moves yet' : 'Loading…'} sub={jobs.data ? 'A move shows here once a customer hires you.' : undefined} />}
    </Group>
    <Group title="Pending requests (not hired yet)">
      {pending.length ? pending.map((j) => <JobLine key={j.id} j={j} />) : <Row title="No open requests" />}
    </Group>
    </View>
  </View>;
}
