import React, { useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { estimate } from '../lib/load';
import { useStore } from '../lib/store';
import type { Mover } from '../lib/types';
import { Empty, H, Round, Stars, T, Truck, tap } from './kit';
import { C, F, shadow } from './theme';
import { useTabSpace } from './TabBar';

// The truck is always the front of the card. Tapping the top shows the mover's own photos, one at a time.
export const cardTop = (h: number) => h - 190;
function Card({ m, w, h, pane = 0 }: { m: Mover; w: number; h: number; pane?: number }) {
  const { move } = useStore(), e = estimate(m, move.items, move.other), top = cardTop(h), photos = m.photos.slice(0, 5), panes = 1 + photos.length, real = photos.length >= 3;
  return <View style={[{ width: w, height: h, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E5E5' }, shadow]}>
    <View style={{ height: top, backgroundColor: m.tint, borderTopLeftRadius: 23, borderTopRightRadius: 23, overflow: 'hidden', justifyContent: 'flex-end' }}>
      {pane === 0 ? <>{m.cover ? <Image source={{ uri: m.cover }} accessibilityLabel={`${m.name} crew`} style={{ position: 'absolute', left: 0, top: 0, width: w, height: top, backgroundColor: C.fill }} resizeMode="cover" /> : <><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, backgroundColor: m.color, opacity: 0.32 }} /><View style={{ marginBottom: 26, marginLeft: -2 }}><Truck m={m} w={w + 4} /></View></>}
        {real && <View style={{ position: 'absolute', left: 14, top: panes > 1 ? 24 : 14, backgroundColor: 'rgba(0,0,0,.78)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 }}><T size={13} bold color="#fff">{photos.length} real photos</T></View>}</>
        : <Image source={{ uri: photos[pane - 1] }} accessibilityLabel={`Photo ${pane} from ${m.name}`} style={{ position: 'absolute', left: 0, top: 0, width: w, height: top, backgroundColor: C.fill }} resizeMode="cover" />}
      {panes > 1 && <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', gap: 5 }}>{Array.from({ length: panes }, (_, i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: i === pane ? (pane ? '#fff' : C.ink) : pane ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.22)' }} />)}</View>}
    </View>
    <View style={{ padding: 18, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><H size={25} numberOfLines={1} style={{ flex: 1 }}>{m.name}</H><Stars m={m} /></View>
      <T color={C.mut} numberOfLines={1} style={{ marginTop: 3 }}>{m.tagline}</T>
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: C.line, gap: 12 }}><View style={{ flex: 1 }}><H size={25}>{e.label}</H><T size={14} color={C.mut} numberOfLines={1} style={{ marginTop: 3 }}>{e.line}</T></View><T size={14} color={C.mut}>{m.miles != null ? `${m.miles} mi away` : m.city}</T></View>
    </View></View>;
}
export function Deck({ movers, onRestart, index, setIndex }: { movers: Mover[]; index: number; setIndex: (n: number) => void; onRestart: () => void }) {
  const { width } = useWindowDimensions(), [box, setBox] = useState(0), s = useStore(), [note, setNote] = useState('');
  // On iPad the card stays phone-card sized in the middle of the screen, a little taller.
  // The card and its buttons stay above the tab bar, which floats over the bottom of the screen.
  const space = useTabSpace(), w = Math.min(width - 32, 520), h = Math.min(width >= 700 ? 620 : 500, box - 84 - space), x = useRef(new Animated.Value(0)).current, m = movers[index], next = movers[index + 1];
  const [pane, setPane] = useState(0), cardY = useRef(0), deckRef = useRef<React.ComponentRef<typeof View>>(null), tapAt = useRef((_y: number) => {});
  tapAt.current = (y) => { const panes = 1 + (m?.photos.slice(0, 5).length ?? 0); if (panes > 1 && y - cardY.current < cardTop(h)) { tap(); setPane((pane + 1) % panes); } else open.current(); };
  const act = useRef<(d: number) => void>(() => {});
  act.current = (d) => {
    if (!m) return;
    if (d > 0 && !s.kept.includes(m.id) && !s.keep(m.id)) { setNote('Your shortlist holds three. Remove one first.'); setTimeout(() => setNote(''), 2400); Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(); return; }
    tap(); Animated.timing(x, { toValue: d * (width + 120), duration: 240, useNativeDriver: false }).start(() => { setIndex(index + 1); setPane(0); x.setValue(0); });
  };
  const open = useRef(() => {}); open.current = () => { if (m) router.push(`/mover/${m.id}`); };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6, onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(g.dx),
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) return tapAt.current(g.y0); if (Math.abs(g.dx) > 95 || Math.abs(g.vx) > 0.8) act.current(Math.sign(g.dx)); else Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(); },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
  }), [x]);
  const tape = (dir: 1 | -1) => <Animated.View pointerEvents="none" style={{ position: 'absolute', top: h * 0.3, [dir > 0 ? 'left' : 'right']: -8, height: 58, width: x.interpolate({ inputRange: dir > 0 ? [0, 110] : [-110, 0], outputRange: dir > 0 ? [0, w + 16] : [w + 16, 0], extrapolate: 'clamp' }), backgroundColor: dir > 0 ? C.green : C.kraft, transform: [{ rotate: `${dir * -6}deg` }], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><H size={28} color={dir > 0 ? '#fff' : '#4A2E12'} numberOfLines={1} style={{ fontFamily: F.h8 }}>{dir > 0 ? 'Keep' : 'Pass'}</H></Animated.View>;
  return <View style={{ flex: 1, paddingHorizontal: 16, width: '100%', maxWidth: w + 32, alignSelf: 'center', paddingBottom: space }} onLayout={(e) => setBox(e.nativeEvent.layout.height)}>
    {box > 0 && <View ref={deckRef} onLayout={() => deckRef.current?.measureInWindow((_x, y) => { cardY.current = y; })} style={{ height: h + 10 }}>{m ? <>
      {next && <View style={{ position: 'absolute', top: 14, transform: [{ scale: 0.955 }] }}><Card m={next} w={w} h={h} /></View>}
      <Animated.View {...pan.panHandlers} key={m.id} accessible accessibilityRole="button" accessibilityLabel={`${m.name}. ${estimate(m, s.move.items, s.move.other).label}. Double tap to open.`} accessibilityActions={[{ name: 'activate' }, { name: 'increment', label: 'Keep' }, { name: 'decrement', label: 'Pass' }]} onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' ? open.current() : act.current(e.nativeEvent.actionName === 'increment' ? 1 : -1)} style={{ transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-400, 400], outputRange: ['-13deg', '13deg'] }) }] }}><Card m={m} w={w} h={h} pane={pane} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: 24, overflow: 'hidden' }}>{tape(1)}{tape(-1)}</View></Animated.View></>
      : <Empty title="That's everyone nearby" text="Look through them again, or try another city in Settings." action="Start over" onPress={onRestart} />}</View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      <Round icon="close" label="Pass" size={60} bg="#F3F3F3" color="#141414" onPress={() => act.current(-1)} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Shortlist, ${s.kept.length} of 3`} onPress={() => s.kept.length && router.push('/compare')} style={{ flex: 1, height: 60, borderRadius: 18, backgroundColor: C.fill, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10 }}>{[0, 1, 2].map((i) => { const k = s.mover(s.kept[i]); return <View key={i} style={{ width: 40, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: k?.tint, borderWidth: k ? 0 : 2, borderStyle: 'dashed', borderColor: '#A8A8A8' }}>{k && <Truck m={{ ...k, line1: '', line2: '' }} w={36} />}</View>; })}<T size={14} bold style={{ flex: 1, textAlign: 'center' }}>{s.kept.length > 1 ? 'Compare' : s.kept.length ? 'Add one' : 'Shortlist'}</T></Pressable>
      <Round icon="mark" label="Keep" size={60} bg={C.green} color="#fff" onPress={() => act.current(1)} /></View>
    {!!note && <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 20, right: 20, bottom: 76, backgroundColor: C.ink, borderRadius: 14, padding: 13 }}><T size={15} bold color="#fff" style={{ textAlign: 'center' }}>{note}</T></View>}
  </View>;
}
