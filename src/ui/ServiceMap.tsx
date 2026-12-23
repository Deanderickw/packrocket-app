import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';
import { coverage, edges, fit, group, roomFor, type Placed, type Region } from '../lib/coverage';
import { placed, type ServiceArea } from '../lib/serviceArea';
import { T } from './kit';
import { C } from './theme';

// Coverage is a see-through PackRocket green with a fine green edge, so streets and town names
// on the map stay readable underneath.
const FILL = 'rgba(0,133,62,0.16)', EDGE = 'rgba(0,133,62,0.7)';
const Dot = ({ on }: { on?: boolean }) => <View style={{ width: on ? 16 : 12, height: on ? 16 : 12, borderRadius: 16, backgroundColor: C.green, borderWidth: 2, borderColor: '#fff' }} />;

function useCoverage(area: ServiceArea) {
  return useMemo(() => {
    const pts = placed(area) as Placed[], shapes = coverage(area, pts);
    return { pts, shapes, region: fit(shapes, area.base ? { latitude: area.base.lat, longitude: area.base.lng } : null) };
  }, [area]);
}
const Shapes = ({ shapes }: { shapes: ReturnType<typeof coverage> }) => <>{shapes.map((s, i) => <Polygon key={i} coordinates={s.outer} holes={s.holes} fillColor={FILL} strokeColor={EDGE} strokeWidth={1.25} tappable={false} />)}</>;

// The profile's small map: coverage and dots only, no names. Tapping it opens the full map.
export function ServicePreview({ area, height, onPress }: { area: ServiceArea; height: number; onPress?: () => void }) {
  const { pts, shapes, region } = useCoverage(area);
  if (!region) return null;
  const solo = !pts.length && !shapes.length && area.base;
  return <Pressable accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? "Open the service area map" : "Map of your service areas"} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ height, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.85 : 1 })}>
    <View style={{ flex: 1 }} pointerEvents="none">
      <MapView style={{ flex: 1 }} initialRegion={region} scrollEnabled={false} zoomEnabled={false} rotateEnabled={false} pitchEnabled={false} showsPointsOfInterests={false} toolbarEnabled={false}>
        <Shapes shapes={shapes} />
        {pts.map((p) => <Marker key={p.name + p.lat} coordinate={{ latitude: p.lat, longitude: p.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}><Dot /></Marker>)}
        {solo ? <Marker coordinate={{ latitude: area.base!.lat, longitude: area.base!.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}><Dot /></Marker> : null}
      </MapView>
    </View>
    {!!onPress && <View pointerEvents="none" style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}><T size={13} bold>Tap to explore</T></View>}
  </Pressable>;
}

export type FullMapHandle = { focus: (name: string) => void; showAll: () => void };
// The full map: pan and zoom, nearby towns grouped into a numbered bubble until there's room,
// and town names shown only where they don't run into each other.
export const ServiceFullMap = forwardRef<FullMapHandle, { area: ServiceArea; bottomInset: number; selected?: string; onSelect: (name?: string) => void }>(
  function ServiceFullMap({ area, bottomInset, selected, onSelect }, ref) {
    const { pts, shapes, region: start } = useCoverage(area);
    const map = useRef<MapView>(null), [size, setSize] = useState({ w: 0, h: 0 }), [view, setView] = useState<Region | undefined>(start);
    const pad = { top: 90, right: 40, bottom: bottomInset + 40, left: 40 };
    const ready = useRef(false), showAll = () => { const e = edges(shapes); if (e.length) map.current?.fitToCoordinates(e, { edgePadding: pad, animated: true }); };
    // Opening or closing the city list changes how much map is visible: refit unless a town is picked.
    useEffect(() => { if (ready.current && !selected) showAll(); }, [bottomInset]); // eslint-disable-line react-hooks/exhaustive-deps
    useImperativeHandle(ref, () => ({
      focus: (name) => { const p = pts.find((t) => t.name === name); if (p) { onSelect(name); map.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.3, longitudeDelta: 0.3 }, 450); } },
      showAll,
    }));
    const usable = { w: size.w, h: size.h - bottomInset };
    const groups = useMemo(() => (view && size.w ? group(pts, view, size.w, size.h) : pts.map((p) => ({ key: p.name + p.lat, towns: [p], lat: p.lat, lng: p.lng }))), [pts, view, size]);
    const named = useMemo(() => (view && size.w ? roomFor(groups, view, usable.w, usable.h, selected) : new Set<string>()), [groups, view, size, selected]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!start) return null;
    return <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <MapView ref={map} style={{ flex: 1 }} initialRegion={start} rotateEnabled={false} pitchEnabled={false} showsPointsOfInterests={false} toolbarEnabled={false} showsCompass={false}
        onMapReady={() => { ready.current = true; showAll(); }} onRegionChangeComplete={(r) => setView(r)} onPress={() => onSelect(undefined)}>
        <Shapes shapes={shapes} />
        {groups.map((g) => {
          if (g.towns.length > 1) {
            const n = g.towns.length;
            return <Marker key={'g' + g.key} coordinate={{ latitude: g.lat, longitude: g.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}
              accessibilityLabel={`${n} towns: ${g.towns.map((t) => t.name).join(', ')}. Tap to zoom in.`}
              onPress={() => map.current?.fitToCoordinates(g.towns.map((t) => ({ latitude: t.lat, longitude: t.lng })), { edgePadding: { top: 140, right: 90, bottom: bottomInset + 90, left: 90 }, animated: true })}>
              <View style={{ minWidth: 32, height: 32, paddingHorizontal: 8, borderRadius: 16, backgroundColor: C.green, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><T size={14} bold color="#fff">{n}</T></View>
            </Marker>;
          }
          const t = g.towns[0], on = t.name === selected, label = named.has(t.name) || on, text = on && t.state ? `${t.name}, ${t.state}` : t.name;
          // The marker is only as wide as its dot and name, so it never catches taps meant for the map.
          const dot = on ? 16 : 12, wide = label ? dot + 6 + Math.ceil(text.length * 7.6) + 20 : dot;
          return <Marker key={`t${t.name}${label ? 1 : 0}${on ? 1 : 0}`} coordinate={{ latitude: t.lat, longitude: t.lng }} anchor={{ x: dot / 2 / wide, y: 0.5 }} tracksViewChanges={false} zIndex={on ? 2 : 1}
            accessibilityLabel={[t.name, t.state].filter(Boolean).join(', ')} onPress={(e) => { e.stopPropagation(); onSelect(t.name); }}>
            <View style={{ width: wide, height: 26, flexDirection: 'row', alignItems: 'center' }}>
              <Dot on={on} />
              {label && <View style={{ marginLeft: 6, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, borderWidth: on ? 1.5 : 1, borderColor: on ? C.green : C.line }}><T size={13} bold={on} color={C.ink} numberOfLines={1}>{text}</T></View>}
            </View>
          </Marker>;
        })}
        {!pts.length && !shapes.length && area.base ? <Marker coordinate={{ latitude: area.base.lat, longitude: area.base.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}><Dot /></Marker> : null}
      </MapView>
    </View>;
  });
