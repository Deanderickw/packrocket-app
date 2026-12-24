import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { more, useLive, type Stats } from '../../lib/live';
import { ErrorLine } from '../../ui/form';
import { H, T } from '../../ui/kit';
import { Chips, Screen } from '../../ui/settingsKit';
import { C, F } from '../../ui/theme';

const RANGES = ['This month', 'Last month', '90 days', 'All time'] as const;
const KEY: Record<(typeof RANGES)[number], string> = { 'This month': 'month', 'Last month': 'last_month', '90 days': '90d', 'All time': 'all' };
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const mins = (m: number | null) => m == null ? '–' : m < 60 ? `${Math.round(m)} min` : m < 48 * 60 ? `${(m / 60).toFixed(m < 600 ? 1 : 0)} hr` : `${Math.round(m / 1440)} days`;

// Completed moves per month, last six months.
function Bars({ data }: { data: Stats['monthly'] }) {
  const W = 320, H2 = 150, max = Math.max(1, ...data.map((d) => d.completed)), bw = 30, gap = (W - bw * data.length) / (data.length + 1);
  return <Svg width="100%" height={H2 + 22} viewBox={`0 0 ${W} ${H2 + 22}`} accessibilityLabel={`Completed moves by month: ${data.map((d) => `${d.completed} in ${new Date(d.month + '-15').toLocaleDateString('en-US', { month: 'long' })}`).join(', ')}`}>
    {data.map((d, i) => { const h = (d.completed / max) * (H2 - 24), x = gap + i * (bw + gap); return <G key={d.month}>
      <Rect x={x} y={H2 - h} width={bw} height={Math.max(h, 2)} rx={4} fill={d.completed ? C.green : C.line} />
      {d.completed > 0 && <SvgText fontFamily={F.h6} x={x + bw / 2} y={H2 - h - 6} fontSize={12} fontWeight="700" fill={C.ink} textAnchor="middle">{d.completed}</SvgText>}
      <SvgText fontFamily={F.h6} x={x + bw / 2} y={H2 + 16} fontSize={11} fill={C.mut} textAnchor="middle">{new Date(d.month + '-15').toLocaleDateString('en-US', { month: 'short' })}</SvgText>
    </G>; })}
  </Svg>;
}
// Where requests ended up.
function Donut({ parts }: { parts: { label: string; n: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.n, 0), r = 46, L = 2 * Math.PI * r; let at = 0;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
    <Svg width={120} height={120} viewBox="0 0 120 120" accessibilityLabel={parts.map((p) => `${p.n} ${p.label}`).join(', ')}>
      <Circle cx={60} cy={60} r={r} stroke={C.line} strokeWidth={16} fill="none" />
      {total > 0 && parts.filter((p) => p.n).map((p) => { const len = (p.n / total) * L, el = <Circle key={p.label} cx={60} cy={60} r={r} stroke={p.color} strokeWidth={16} fill="none" strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-at} transform="rotate(-90 60 60)" />; at += len; return el; })}
      <SvgText fontFamily={F.h6} x={60} y={66} fontSize={20} fontWeight="700" fill={C.ink} textAnchor="middle">{total}</SvgText>
    </Svg>
    <View style={{ gap: 6, flex: 1 }}>{parts.map((p) => <View key={p.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.color }} /><T size={14} style={{ flex: 1 }}>{p.label}</T><T size={14} bold>{p.n}</T></View>)}</View>
  </View>;
}

// Real numbers from this mover's own requests, bookings and reviews; nothing filled in.
export default function Performance() {
  const [range, setRange] = useState<(typeof RANGES)[number]>('This month');
  const live = useLive(() => more.stats(KEY[range]), 60000, true, `stats.${KEY[range]}`), s = live.data;
  const Tile = ({ v, label }: { v: string; label: string }) => <View style={{ width: '50%', paddingVertical: 12, paddingRight: 12, borderBottomWidth: 1, borderColor: C.line }}><H size={24}>{v}</H><T size={13} color={C.mut}>{label}</T></View>;
  return <Screen title="Performance">
    <Chips options={RANGES} value={range} onChange={setRange} />
    <ErrorLine text={live.error} />
    {s && s.requests === 0 && s.reviews === 0 ? <View style={{ gap: 6, paddingVertical: 20 }}><H size={20}>Nothing to show yet</H><T color={C.mut}>{range === 'All time' ? 'Your numbers start with your first request. Keep your profile and service areas up to date so customers can find you.' : 'No requests in this period. Try All time.'}</T></View>
    : s && <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderColor: C.line }}>
        <Tile v={String(s.requests)} label="Requests" />
        <Tile v={String(s.booked)} label="Booked (fee paid)" />
        <Tile v={s.conversion == null ? '–' : `${Math.round(s.conversion * 100)}%`} label="Requests that booked" />
        <Tile v={mins(s.responseMinutes)} label="Average time to answer" />
        <Tile v={String(s.upcoming)} label="Upcoming moves" />
        <Tile v={String(s.completed)} label="Completed moves" />
        <Tile v={String(s.cancelled)} label="Cancelled" />
        <Tile v={String(s.declined)} label="Declined" />
        <Tile v={s.rating == null ? '–' : `${s.rating.toFixed(1)} ★`} label={`Average rating, ${s.reviews} ${s.reviews === 1 ? 'review' : 'reviews'}`} />
        <Tile v={money(s.agreedValue)} label="Agreed price of completed moves" />
      </View>
      <T size={13} color={C.mut}>Agreed price is what you and the customer settled on in your offer. PackRocket doesn't collect it, so it isn't counted as money received.</T>
      <View style={{ gap: 8 }}><H size={18}>Completed moves, last 6 months</H><Bars data={s.monthly} /></View>
      <View style={{ gap: 10 }}><H size={18}>How requests ended</H><Donut parts={[
        { label: 'Booked', n: s.booked, color: C.green },
        { label: 'Still open', n: s.open, color: '#D98E04' },
        { label: 'Declined', n: s.declined, color: C.night2 },
        { label: 'Cancelled', n: s.cancelled, color: C.red },
      ]} /></View>
    </>}
  </Screen>;
}
