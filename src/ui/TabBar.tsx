import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon, T, tap } from './kit';
import type { IconName } from './icons';
import { C } from './theme';
import { WIDE } from '../lib/layout';

// The bottom bar: a white bar with a curved notch, and a green circle floating in the notch
// holding the active tab's icon. Both slide to the selected tab together on one spring, and the circle
// gives a small squeeze as it moves.
// The circle sits low enough in the notch that the gap down to its label matches the gap
// between every other icon and its label, so all labels read as one even row.
const BAR = 56, BALL = 46, DEPTH = 32, HALF = 52; // bar height, circle size, notch depth, half the notch width
const GAP = 4; // the even ring of space between the circle and the bottom of the notch
// The bar floats over the screens, so what's behind it shows through the notch and the glass circle.
// Screens leave this much room at the bottom (the map tab lets the map run underneath).
export const useTabSpace = () => BAR + useSafeAreaInsets().bottom;
// How far the green circle rises above the top of the bar: anything sitting on the bar must clear it.
export const BALL_RISE = BALL + GAP - DEPTH;
const AnimatedSvg = Animated.createAnimatedComponent(Svg);

// One wide bar drawn once with the notch in its middle, slid sideways so the notch sits under the tab.
function barPath(w: number) {
  const c = w, h = BAR + 60; // notch at x = w on a 2w-wide drawing; extra height runs under the home indicator
  return `M0 0 H${c - HALF} C${c - HALF + 14} 0 ${c - 34} ${DEPTH} ${c} ${DEPTH} C${c + 34} ${DEPTH} ${c + HALF - 14} 0 ${c + HALF} 0 H${2 * w} V${h} H0 Z`;
}
function edgePath(w: number) {
  const c = w;
  return `M0 0.5 H${c - HALF} C${c - HALF + 14} 0.5 ${c - 34} ${DEPTH + 0.5} ${c} ${DEPTH + 0.5} C${c + 34} ${DEPTH + 0.5} ${c + HALF - 14} 0.5 ${c + HALF} 0.5 H${2 * w}`;
}

export function TabBar({ state, descriptors, emitter, navigateToTab, icons, badges = {} }: BottomTabBarProps & { icons: Record<string, IconName>; badges?: Record<string, number> }) {
  // On iPad the tabs sit in a centered group (as wide as a phone bar, up to 640) and the white bar runs on to both edges.
  const { width: screen } = useWindowDimensions(), { bottom } = useSafeAreaInsets(), n = state.routes.length;
  const width = screen >= WIDE ? Math.min(screen, 640) : screen, side = (screen - width) / 2, slot = width / n;
  const notch = useRef(new Animated.Value(state.index)).current, ball = useRef(new Animated.Value(state.index)).current, swell = useRef(new Animated.Value(1)).current;
  const [still, setStill] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill); return () => s.remove(); }, []);
  useEffect(() => {
    if (still) { notch.setValue(state.index); ball.setValue(state.index); return; }
    Animated.parallel([
      Animated.spring(notch, { toValue: state.index, useNativeDriver: true, stiffness: 220, damping: 22, mass: 0.9 }),
      Animated.spring(ball, { toValue: state.index, useNativeDriver: true, stiffness: 220, damping: 22, mass: 0.9 }), // same spring as the notch, so they move together
      Animated.sequence([
        Animated.timing(swell, { toValue: 0.82, duration: 110, useNativeDriver: true }),
        Animated.spring(swell, { toValue: 1, useNativeDriver: true, stiffness: 260, damping: 11 }),
      ]),
    ]).start();
  }, [state.index, still, notch, ball, swell]);

  const xs = state.routes.map((_, i) => slot * (i + 0.5)), range = state.routes.map((_, i) => i);
  const notchX = notch.interpolate({ inputRange: range.length > 1 ? range : [0, 1], outputRange: range.length > 1 ? xs.map((x) => x - width) : [xs[0] - width, xs[0] - width] });
  const ballX = ball.interpolate({ inputRange: range.length > 1 ? range : [0, 1], outputRange: range.length > 1 ? xs.map((x) => x - BALL / 2) : [xs[0] - BALL / 2, xs[0] - BALL / 2] });
  const active = state.routes[state.index], activeIcon = icons[active.name] ?? 'home';

  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR + bottom }}>
    {side > 0 && <><View pointerEvents="none" style={[styles.wing, { left: 0, width: side + 1 }]} /><View pointerEvents="none" style={[styles.wing, { right: 0, width: side + 1 }]} /></>}
    <View pointerEvents="box-none" style={{ position: 'absolute', left: side, width, top: 0, bottom: 0 }}>
    {/* Only the sliding bar drawing is clipped to the tab group; the green ball rises above the bar, so it must not be. */}
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
    <AnimatedSvg width={width * 2} height={BAR + bottom + 2} style={[StyleSheet.absoluteFill, { width: width * 2, transform: [{ translateX: notchX }] }]}>
      <Path d={barPath(width)} fill="#fff" />
      <Path d={edgePath(width)} stroke="#E5E5E5" strokeWidth={1} fill="none" />
    </AnimatedSvg>
    </View>
    <Animated.View pointerEvents="none" style={[styles.ball, { transform: [{ translateX: ballX }, { scale: swell }] }]}><Icon name={activeIcon} color="#fff" size={21} /></Animated.View>
    <View style={{ flexDirection: 'row', height: BAR }}>
      {state.routes.map((route, i) => {
        const on = i === state.index, { options } = descriptors[route.key], label = String(options.title ?? route.name);
        const press = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !e.defaultPrevented) { tap(); navigateToTab(route.key); }
        };
        const count = badges[route.name] ?? 0;
        return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={count ? `${label}, ${count} new` : label} onPress={press} onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          style={{ flex: 1, alignItems: 'center', paddingTop: 8, gap: 2 }}>
          <View style={{ height: 24, justifyContent: 'center', opacity: on ? 0 : 1 }}><Icon name={icons[route.name] ?? 'home'} color={C.mut} size={22} /></View>
          {count > 0 && !on && <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: '50%', marginLeft: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: '#D93025', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><T size={11} bold color="#fff" style={{ lineHeight: 13 }}>{count > 9 ? '9+' : count}</T></View>}
          {/* Every label sits on the same line, just below the notch. */}
          <T size={11} bold numberOfLines={1} maxFontSizeMultiplier={1.2} color={on ? C.green : C.mut} style={{ lineHeight: 14 }}>{label}</T>
        </Pressable>;
      })}
    </View>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  wing: { position: 'absolute', top: 0, bottom: 0, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#E5E5E5' },
  ball: {
    position: 'absolute', left: 0, top: DEPTH - GAP - BALL, width: BALL, height: BALL, borderRadius: BALL, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center',
  },
});
