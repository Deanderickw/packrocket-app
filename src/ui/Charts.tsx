import { View } from 'react-native';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { T } from './kit';
import { C, F } from './theme';

const mon = (m: string, style: 'short' | 'long' = 'short') => new Date(m + '-15').toLocaleDateString('en-US', { month: style });

// Bars per month. With two series, each month gets a pair (light, then green).
export function MonthBars({ data, a, b, aLabel, bLabel }: { data: { month: string; [k: string]: any }[]; a: string; b?: string; aLabel: string; bLabel?: string }) {
  const W = 320, H = 140, max = Math.max(1, ...data.map((d) => Math.max(d[a] ?? 0, b ? d[b] ?? 0 : 0))), slot = W / data.length, bw = b ? 13 : 28;
  return <View style={{ gap: 6 }}>
    <Svg width="100%" height={H + 22} viewBox={`0 0 ${W} ${H + 22}`} accessibilityLabel={data.map((d) => `${mon(d.month, 'long')}: ${d[a] ?? 0} ${aLabel}${b ? `, ${d[b] ?? 0} ${bLabel}` : ''}`).join('; ')}>
      {data.map((d, i) => {
        const cx = slot * i + slot / 2, bars = b ? [[a, '#B7D9C3', cx - bw - 1], [b, C.green, cx + 1]] : [[a, C.green, cx - bw / 2]];
        return <G key={d.month}>
          {bars.map(([k, fill, x]) => { const v = d[k as string] ?? 0, h = (v / max) * (H - 22); return <G key={k as string}>
            <Rect x={x as number} y={H - Math.max(h, 2)} width={bw} height={Math.max(h, 2)} rx={3} fill={v ? (fill as string) : C.line} />
            {v > 0 && <SvgText fontFamily={F.h6} x={(x as number) + bw / 2} y={H - h - 5} fontSize={11} fill={C.ink} textAnchor="middle">{v}</SvgText>}
          </G>; })}
          <SvgText fontFamily={F.h6} x={cx} y={H + 16} fontSize={11} fill={C.mut} textAnchor="middle">{mon(d.month)}</SvgText>
        </G>;
      })}
    </Svg>
    {b && <View style={{ flexDirection: 'row', gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#B7D9C3' }} /><T size={13} color={C.mut}>{aLabel}</T></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: C.green }} /><T size={13} color={C.mut}>{bLabel}</T></View>
    </View>}
  </View>;
}

export function Donut({ parts }: { parts: { label: string; n: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.n, 0), r = 46, L = 2 * Math.PI * r; let at = 0;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
    <Svg width={120} height={120} viewBox="0 0 120 120" accessibilityLabel={parts.map((p) => `${p.n} ${p.label}`).join(', ')}>
      <Circle cx={60} cy={60} r={r} stroke={C.line} strokeWidth={16} fill="none" />
      {total > 0 && parts.filter((p) => p.n).map((p) => { const len = (p.n / total) * L, el = <Circle key={p.label} cx={60} cy={60} r={r} stroke={p.color} strokeWidth={16} fill="none" strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-at} transform="rotate(-90 60 60)" />; at += len; return el; })}
      <SvgText fontFamily={F.h7} x={60} y={67} fontSize={22} fill={C.ink} textAnchor="middle">{total}</SvgText>
    </Svg>
    <View style={{ gap: 7, flex: 1 }}>{parts.map((p) => <View key={p.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.color }} /><T size={14} style={{ flex: 1 }}>{p.label}</T><T size={14} bold>{p.n}</T></View>)}</View>
  </View>;
}
