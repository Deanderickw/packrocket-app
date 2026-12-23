import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon, T, tap } from './kit';
import type { IconName } from './icons';
import { C } from './theme';

// The bottom bar: a white bar with a curved notch and a green circle resting in it.
// Changing tabs plays in three beats:
//   1. the circle sinks into the bar and disappears,
//   2. the empty notch slides to the new tab, going shallow and wide as it travels,
//   3. the notch deepens again and the circle rises out of it with the new icon.
const BAR = 56, BALL = 46, DEPTH = 28, HALF = 50; // bar height, circle size, notch depth, half the notch width
const GAP = DEPTH - BALL / 2; // the even ring of space between the circle and the notch
const SINK = 170, TRAVEL = 420, RISE_AT = 430; // ms

// The bar with its notch centered at x. `deep` 1 is a full notch; smaller is shallower. `wide` stretches it.
function bar(width: number, x: number, deep: number, wide: number, h: number) {
  const d = DEPTH * deep, w = HALF * wide, k = 14 * wide, j = 34 * wide;
  return `M0 0 H${x - w} C${x - w + k} 0 ${x - j} ${d} ${x} ${d} C${x + j} ${d} ${x + w - k} 0 ${x + w} 0 H${width} V${h} H0 Z`;
}
function edge(width: number, x: number, deep: number, wide: number) {
  const d = DEPTH * deep + 0.5, w = HALF * wide, k = 14 * wide, j = 34 * wide;
  return `M0 0.5 H${x - w} C${x - w + k} 0.5 ${x - j} ${d} ${x} ${d} C${x + j} ${d} ${x + w - k} 0.5 ${x + w} 0.5 H${width}`;
}

export function TabBar({ state, descriptors, emitter, navigateToTab, icons }: BottomTabBarProps & { icons: Record<string, IconName> }) {
  const { width } = useWindowDimensions(), { bottom } = useSafeAreaInsets(), n = state.routes.length, slot = width / n, center = (i: number) => slot * (i + 0.5);
  const [still, setStill] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill); return () => s.remove(); }, []);

  // The notch is redrawn each frame from these numbers; the circle moves on the native driver.
  const [notch, setNotch] = useState({ x: center(state.index), deep: 1, wide: 1 });
  const [ballIcon, setBallIcon] = useState<IconName>(icons[state.routes[state.index].name] ?? 'home');
  const [lit, setLit] = useState(state.index); // the tab whose icon is up in the circle; its own icon is hidden
  const ballX = useRef(new Animated.Value(center(state.index) - BALL / 2)).current, sink = useRef(new Animated.Value(0)).current;
  const travel = useRef(new Animated.Value(0)).current, from = useRef(state.index), timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const to = state.index, a = center(from.current), b = center(to), icon = icons[state.routes[to].name] ?? 'home';
    timers.current.forEach(clearTimeout); timers.current = [];
    travel.stopAnimation(); sink.stopAnimation(); travel.removeAllListeners();
    if (from.current === to || still) {
      from.current = to; setNotch({ x: b, deep: 1, wide: 1 }); ballX.setValue(b - BALL / 2); sink.setValue(0); setBallIcon(icon); setLit(to); return;
    }
    from.current = to;
    // 1. Sink.
    Animated.timing(sink, { toValue: 1, duration: SINK, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
    timers.current.push(setTimeout(() => setLit(-1), SINK)); // the old tab gets its icon back once the circle is gone
    // 2. Travel: the notch eases across, shallower and wider in the middle of the trip.
    travel.setValue(0);
    travel.addListener(({ value: t }) => {
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, arc = Math.sin(Math.PI * t);
      setNotch({ x: a + (b - a) * e, deep: 1 - 0.55 * arc, wide: 1 + 0.45 * arc });
    });
    Animated.timing(travel, { toValue: 1, duration: TRAVEL, delay: SINK - 60, easing: Easing.linear, useNativeDriver: false }).start(() => travel.removeAllListeners());
    // 3. Rise at the new tab, with a little overshoot.
    timers.current.push(setTimeout(() => {
      ballX.setValue(b - BALL / 2); setBallIcon(icon); setLit(to);
      Animated.spring(sink, { toValue: 0, useNativeDriver: true, stiffness: 240, damping: 15, mass: 0.8 }).start();
    }, RISE_AT));
  }, [state.index, still, width]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { timers.current.forEach(clearTimeout); travel.removeAllListeners(); }, [travel]);

  const h = BAR + bottom + 2;
  return <View style={{ height: BAR + bottom }}>
    {/* The circle sits behind the bar, so sinking hides it inside the bar and rising brings it back up through the notch. */}
    <Animated.View pointerEvents="none" style={[styles.ball, { transform: [{ translateX: ballX }, { translateY: sink.interpolate({ inputRange: [0, 1], outputRange: [0, BALL + 6] }) }, { scale: sink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }) }] }]}><Icon name={ballIcon} color="#fff" size={21} /></Animated.View>
    <Svg width={width} height={h} style={StyleSheet.absoluteFill}>
      <Path d={bar(width, notch.x, notch.deep, notch.wide, h)} fill="#fff" />
      <Path d={edge(width, notch.x, notch.deep, notch.wide)} stroke="#DCE5DF" strokeWidth={1} fill="none" />
    </Svg>
    <View style={{ flexDirection: 'row', height: BAR }}>
      {state.routes.map((route, i) => {
        const on = i === state.index, { options } = descriptors[route.key], label = String(options.title ?? route.name);
        const press = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !e.defaultPrevented) { tap(); navigateToTab(route.key); }
        };
        return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={press} onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          style={{ flex: 1, alignItems: 'center', paddingTop: 8, gap: 2 }}>
          <View style={{ height: 24, justifyContent: 'center', opacity: i === lit ? 0 : 1 }}><Icon name={icons[route.name] ?? 'home'} color={C.mut} size={22} /></View>
          {/* Every label sits on the same line, just below the notch. */}
          <T size={11} bold numberOfLines={1} color={on ? C.green : C.mut} style={{ lineHeight: 14 }}>{label}</T>
        </Pressable>;
      })}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  ball: { position: 'absolute', left: 0, top: DEPTH - GAP - BALL, width: BALL, height: BALL, borderRadius: BALL, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
});
