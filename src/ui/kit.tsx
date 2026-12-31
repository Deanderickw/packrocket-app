import * as Haptics from 'expo-haptics';
import { useMemo, type ReactNode } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Image as SvgImage, Rect, SvgXml, Text as SvgText } from 'react-native-svg';
import type { Mover } from '../lib/types';
import { ART, LOAD_LAYERS, type ArtName } from './art';
import { ICONS, type IconName } from './icons';
import { C, F } from './theme';
import { column, READ, useLayout } from '../lib/layout';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function Art({ name, w, h, color = '#FFFFFF', skin = '#A66B45', slice }: { name: ArtName; w: number; h: number; color?: string; skin?: string; slice?: boolean }) {
  const xml = useMemo(() => ART[name].replace(/currentColor/g, color).replace(/#SKIN/g, skin), [name, color, skin]);
  return <SvgXml xml={xml} width={w} height={h} preserveAspectRatio={slice ? 'xMidYMid slice' : 'xMidYMid meet'} />;
}
export function Icon({ name, size = 22, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  const xml = useMemo(() => `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name].replace(/currentColor/g, color)}</svg>`, [name, color]);
  return <SvgXml xml={xml} width={size} height={size} />;
}
// The brand object: a truck wearing the mover's paint and lettering.
export function Truck({ m, w }: { m: Pick<Mover, 'color' | 'onColor' | 'line1' | 'line2' | 'font' | 'fontSize' | 'logo'>; w: number }) {
  const h = w * 150 / 320, two = !!m.line2;
  // The mover's own logo goes on a white plate on the side of the box.
  if (m.logo) return <View style={{ width: w, height: h }}><Art name="truck" w={w} h={h} color={m.color} /><Svg width={w} height={h} viewBox="0 0 320 150" style={StyleSheet.absoluteFill}><Rect x={40} y={24} width={146} height={68} rx={10} fill="#fff" /><SvgImage href={{ uri: m.logo }} x={46} y={28} width={134} height={60} preserveAspectRatio="xMidYMid meet" /></Svg></View>;
  return <View style={{ width: w, height: h }}>
    <Art name="truck" w={w} h={h} color={m.color} />
    <Svg width={w} height={h} viewBox="0 0 320 150" style={StyleSheet.absoluteFill}>
      <SvgText x={113} y={two ? 58 : 70} fontFamily={m.font} fontSize={m.fontSize} fill={m.onColor} textAnchor="middle">{m.line1}</SvgText>
      {two && <SvgText x={113} y={86} fontFamily={m.font} fontSize={m.fontSize} fill={m.onColor} textAnchor="middle">{m.line2}</SvgText>}
    </Svg></View>;
}
// The customer's own load inside a blank truck. Things they have not listed show faintly.
export function LoadedTruck({ items, w }: { items: Record<string, number>; w: number }) {
  const h = w * 150 / 320;
  const xml = useMemo(() => {
    let boxes = 0;
    const g = LOAD_LAYERS.map(([k, x]) => {
      const key = k === 'mattress' ? 'bed' : k, on = key === 'box' ? (items.box ?? 0) > boxes++ * 5 : (items[key] ?? 0) > 0;
      return `<g opacity="${on ? 1 : 0.14}">${x}</g>`;
    }).join('');
    return ART.truckopen.replace('</svg>', g + '</svg>');
  }, [items]);
  return <SvgXml xml={xml} width={w} height={h} />;
}

type P = TextProps & { size?: number; color?: string; bold?: boolean; style?: StyleProp<TextStyle> };
export const T = ({ size = 16, color = C.ink, bold, style, ...p }: P) => <Text maxFontSizeMultiplier={1.5} {...p} style={[{ fontSize: size, lineHeight: Math.round(size * 1.36), color, fontWeight: bold ? '600' : '400' }, style]} />;
export const H = ({ size = 22, color = C.ink, style, ...p }: P) => <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} {...p} style={[{ fontFamily: F.h7, fontSize: size, lineHeight: Math.round(size * 1.08), color, letterSpacing: size > 28 ? -0.5 : 0 }, style]} />;

export function Btn({ title, onPress, kind = 'main', style, disabled }: { title: string; onPress: () => void; kind?: 'main' | 'soft' | 'outline' | 'white' | 'night' | 'danger'; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const [bg, fg] = { main: [C.green, '#fff'], soft: ['#F3F3F3', C.ink], outline: ['#fff', C.ink], white: ['#fff', C.ink], night: [C.night2, '#fff'], danger: [C.red, '#fff'] }[kind];
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={({ pressed }) => [{ height: 54, borderRadius: 16, backgroundColor: bg, borderWidth: kind === 'outline' ? 1 : 0, borderColor: C.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 }, style]}>
    <T size={17} color={fg} bold numberOfLines={1}>{title}</T></Pressable>;
}
export function Round({ icon, label, onPress, bg = C.fill, color = C.ink, size = 44 }: { icon: IconName; label: string; onPress: () => void; bg?: string; color?: string; size?: number }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ width: size, height: size, borderRadius: size, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}><Icon name={icon} color={color} size={size > 50 ? 26 : 22} /></Pressable>;
}
// Space above a page's header: below the status bar and Dynamic Island when the page fills the screen,
// and a small gap when it opens as a sheet (where the top inset is zero). Never a fixed device number.
export const useTopGap = (min = 18) => { const { top } = useSafeAreaInsets(); return Math.max(top + 8, min); };
export const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
// The back row lines up with the page under it: the full width on iPhone, the centered column on iPad.
export const Top = ({ right, bg, max = READ }: { right?: ReactNode; bg?: string; max?: number }) => {
  const { top } = useSafeAreaInsets(), { wide } = useLayout();
  return <View style={{ paddingTop: top + 8, paddingHorizontal: wide ? 32 : 16, backgroundColor: bg }}><View style={[column(max + (wide ? 0 : 32)), { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}><Round icon="back" label="Back" onPress={back} bg={bg ? '#fff' : C.fill} />{right}</View></View>;
};
// Bottom buttons: full width on iPhone; on iPad they sit in a centered column so a button never stretches across the screen.
export const Dock = ({ children, max = 560 }: { children: ReactNode; max?: number }) => {
  const { bottom } = useSafeAreaInsets();
  return <View style={{ borderTopWidth: 1, borderColor: C.line, backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(16, bottom) }}><View style={column(max)}>{children}</View></View>;
};
export function Segments<X extends string>({ options, value, onChange }: { options: readonly X[]; value: X; onChange: (x: X) => void }) {
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: C.fill, borderRadius: 12, padding: 3 }}>{options.map((o) => <Pressable key={o} accessibilityRole="tab" accessibilityState={{ selected: o === value }} onPress={() => { tap(); onChange(o); }} style={{ flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: o === value ? '#fff' : 'transparent' }}><T size={15} bold>{o}</T></Pressable>)}</View>;
}
export const Stars = ({ m, size = 16 }: { m: Mover; size?: number }) => <View style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}><Icon name="star" size={size - 2} color={m.rating ? C.ink : '#9AA0A6'} /><T size={size} bold color={m.rating ? C.ink : C.mut}>{m.rating ? m.rating.toFixed(1) : 'New'}</T></View>;
export const Thumb = ({ m, w = 116, h = 84 }: { m: Mover; w?: number; h?: number }) => <View style={{ width: w, height: h, borderRadius: w > 150 ? 18 : 14, backgroundColor: m.tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><Truck m={m} w={w * 0.9} /></View>;
export const Photo = ({ uri, w, h }: { uri: string; w: number; h: number }) => <Image source={{ uri }} accessibilityLabel="Photo from this mover" style={{ width: w, height: h, borderRadius: 18, backgroundColor: C.fill }} />;
export const Empty = ({ title, text, action, onPress }: { title: string; text: string; action?: string; onPress?: () => void }) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 }}><Art name="it-box" w={88} h={70} /><H style={{ textAlign: 'center' }}>{title}</H><T color={C.mut} style={{ textAlign: 'center', maxWidth: 280 }}>{text}</T>{action && onPress && <Btn kind="soft" title={action} onPress={onPress} style={{ marginTop: 8, paddingHorizontal: 26 }} />}</View>;
