import { useRef, type ReactNode } from 'react';
import { ActionSheetIOS, Alert, Animated, PanResponder, Platform, Pressable, View } from 'react-native';
import { T } from './kit';

export type SwipeAction = { label: string; color: string; onPress: () => void };
const W = 88;

// A row that slides left to show its actions. Long-press opens the same actions as a menu,
// for people who don't swipe. A drag never also counts as a tap.
export function SwipeRow({ actions, onPress, title, children }: { actions: SwipeAction[]; onPress: () => void; title: string; children: ReactNode }) {
  const x = useRef(new Animated.Value(0)).current, open = useRef(false), swiped = useRef(0), full = W * actions.length;
  const shut = () => { open.current = false; Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(); };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => actions.length > 0 && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(Math.min(0, Math.max(-full - 20, g.dx + (open.current ? -full : 0)))),
    onPanResponderRelease: (_, g) => {
      swiped.current = Date.now();
      const to = g.dx + (open.current ? -full : 0) < -W / 2 ? -full : 0;
      open.current = to !== 0; Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0 }).start();
    },
    onPanResponderTerminate: shut,
  })).current;
  const menu = () => {
    if (!actions.length) return;
    if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ title, options: [...actions.map((a) => a.label), 'Cancel'], cancelButtonIndex: actions.length, destructiveButtonIndex: actions.findIndex((a) => a.label.startsWith('Delete') || a.label.startsWith('Remove')) }, (i) => actions[i]?.onPress());
    else Alert.alert(title, undefined, [...actions.map((a) => ({ text: a.label, onPress: a.onPress })), { text: 'Cancel', style: 'cancel' as const }]);
  };
  return <View style={{ overflow: 'hidden' }}>
    {actions.length > 0 && <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
      {actions.map((a) => <Pressable key={a.label} accessibilityRole="button" accessibilityLabel={`${a.label} ${title}`} onPress={() => { shut(); a.onPress(); }} style={{ width: W, backgroundColor: a.color, alignItems: 'center', justifyContent: 'center' }}><T bold size={14} color="#fff">{a.label}</T></Pressable>)}
    </View>}
    <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }], backgroundColor: '#fff' }}>
      <Pressable accessibilityRole="button" accessibilityHint={actions.length ? 'Swipe left or long-press for more' : undefined} onPress={() => { if (Date.now() - swiped.current < 400) return; if (open.current) return shut(); onPress(); }} onLongPress={menu}>{children}</Pressable>
    </Animated.View>
  </View>;
}

// Asks before removing something from your own list.
export function confirmRemove(title: string, text: string, run: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${text}`) ?? true) run(); return; }
  Alert.alert(title, text, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: run }]);
}
