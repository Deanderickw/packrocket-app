import { forwardRef, useImperativeHandle, useMemo, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { coverage, fit, group, roomFor, type Placed, type Region, type Shape } from '../lib/coverage';
import { placed, type ServiceArea } from '../lib/serviceArea';
import { T } from './kit';
import { C } from './theme';

// Web preview only: there are no Apple Maps here, so the same coverage, grouping and labels are
// drawn on a plain canvas. Zoom with the + and − buttons.
const FILL = 'rgba(0,133,62,0.16)', EDGE = 'rgba(0,133,62,0.7)';
const at = (lat: number, lng: number, r: Region, w: number, h: number) => [((lng - (r.longitude - r.longitudeDelta / 2)) / r.longitudeDelta) * w, (((r.latitude + r.latitudeDelta / 2) - lat) / r.latitudeDelta) * h];
const path = (s: Shape, r: Region, w: number, h: number) => [s.outer, ...s.holes].map((ring) => ring.map((p, i) => (i ? 'L' : 'M') + at(p.latitude, p.longitude, r, w, h).join(' ')).join('') + 'Z').join('');
const shaped = (r: Region, w: number, h: number): Region => { const k = w / h, lng = Math.max(r.longitudeDelta, r.latitudeDelta * k); return { ...r, longitudeDelta: lng, latitudeDelta: lng / k }; };

function Canvas({ area, view, w, h, selected, onSelect, names }: { area: ServiceArea; view: Region; w: number; h: number; selected?: string; onSelect?: (n?: string) => void; names?: boolean }) {
  const pts = placed(area) as Placed[], shapes = coverage(area, pts), groups = group(pts, view, w, h), room = names ? roomFor(groups, view, w, h, selected) : new Set<string>();
  return <Svg width={w} height={h}>
    <Rect width={w} height={h} fill="#EEF1EC" />
    {shapes.map((s, i) => <Path key={i} d={path(s, view, w, h)} fill={FILL} stroke={EDGE} strokeWidth={1.25} fillRule="evenodd" />)}
    {(names ? groups : pts.map((p) => ({ key: p.name, towns: [p], lat: p.lat, lng: p.lng }))).map((g) => {
      const [x, y] = at(g.lat, g.lng, view, w, h);
      if (g.towns.length > 1) return <G key={g.key}><Circle cx={x} cy={y} r={16} fill={C.green} stroke="#fff" strokeWidth={2} /><SvgText x={x} y={y + 5} fontSize={14} fontWeight="700" fill="#fff" textAnchor="middle">{g.towns.length}</SvgText></G>;
      const t = g.towns[0], on = t.name === selected, label = room.has(t.name), text = on && t.state ? `${t.name}, ${t.state}` : t.name, lw = text.length * 7.6 + 14;
      return <G key={g.key} onPress={() => onSelect?.(t.name)}>
        <Circle cx={x} cy={y} r={on ? 8 : 6} fill={C.green} stroke="#fff" strokeWidth={2} />
        {label && <><Rect x={x + 12} y={y - 11} width={lw} height={22} rx={8} fill="#fff" stroke={on ? C.green : C.line} strokeWidth={on ? 1.5 : 1} /><SvgText x={x + 19} y={y + 4.5} fontSize={13} fontWeight={on ? '700' : '400'} fill={C.ink}>{text}</SvgText></>}
      </G>;
    })}
  </Svg>;
}

export function ServicePreview({ area, height, onPress }: { area: ServiceArea; height: number; onPress?: () => void }) {
  const [w, setW] = useState(0), start = useMemo(() => fit(coverage(area, placed(area) as Placed[]), area.base ? { latitude: area.base.lat, longitude: area.base.lng } : null), [area]);
  if (!start) return null;
  return <Pressable accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? "Open the service area map" : "Map of your service areas"} disabled={!onPress} onPress={onPress} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
    {w > 0 && <Canvas area={area} view={shaped(start, w, height)} w={w} h={height} />}
    {!!onPress && <View pointerEvents="none" style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}><T size={13} bold>Tap to explore</T></View>}
  </Pressable>;
}

export type FullMapHandle = { focus: (name: string) => void; showAll: () => void };
export const ServiceFullMap = forwardRef<FullMapHandle, { area: ServiceArea; bottomInset: number; selected?: string; onSelect: (name?: string) => void }>(
  function ServiceFullMap({ area, bottomInset, selected, onSelect }, ref) {
    const pts = useMemo(() => placed(area) as Placed[], [area]), start = useMemo(() => fit(coverage(area, pts), area.base ? { latitude: area.base.lat, longitude: area.base.lng } : null), [area, pts]);
    const [size, setSize] = useState({ w: 0, h: 0 }), [view, setView] = useState<Region | undefined>();
    const h = Math.max(0, size.h - bottomInset), base = start && size.w && h ? shaped({ ...start, latitudeDelta: start.latitudeDelta * 1.15, longitudeDelta: start.longitudeDelta * 1.15 }, size.w, h) : undefined, cur = view ?? base;
    useImperativeHandle(ref, () => ({
      focus: (name) => { const p = pts.find((t) => t.name === name); if (p && size.w) { onSelect(name); setView(shaped({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.3, longitudeDelta: 0.3 }, size.w, h)); } },
      showAll: () => setView(undefined),
    }));
    const zoom = (k: number) => cur && setView({ ...cur, latitudeDelta: cur.latitudeDelta * k, longitudeDelta: cur.longitudeDelta * k });
    return <View style={{ flex: 1, backgroundColor: '#EEF1EC' }} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {cur && <Canvas area={area} view={cur} w={size.w} h={h} selected={selected} onSelect={onSelect} names />}
      <View style={{ position: 'absolute', right: 16, top: 96, gap: 8 }}>
        {[['+', 0.55], ['−', 1.8]].map(([l, k]) => <Pressable key={l as string} accessibilityLabel={l === '+' ? 'Zoom in' : 'Zoom out'} onPress={() => zoom(k as number)} style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><T size={20} bold>{l as string}</T></Pressable>)}
      </View>
    </View>;
  });
