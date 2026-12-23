import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { Art } from './kit';
import { C } from './theme';

// The opening moment. Its first frame matches the iOS launch screen exactly: brand green, logo centered.
// First launch: the truck glides in under the logo, then the logo settles into the home header (about 1.6s).
// Later launches: the logo just settles into the header (about 0.6s). Reduce Motion: a short fade.
const SEEN = 'packrocket.launched';
const LOGO_W = 236, LOGO_H = 59, HEADER_W = 112; // splash.png draws the logo 236 wide; home draws it 112 wide
const out = Easing.bezier(0.22, 1, 0.36, 1), inOut = Easing.bezier(0.65, 0, 0.35, 1);

export function Launch() {
  const { ready, session } = useAuth(), { width, height } = useWindowDimensions(), { top } = useSafeAreaInsets();
  const [gone, setGone] = useState(false), [truck, setTruck] = useState(false);
  const bg = useRef(new Animated.Value(1)).current, truckX = useRef(new Animated.Value(-width * 1.2)).current, truckFade = useRef(new Animated.Value(1)).current;
  const logoX = useRef(new Animated.Value(0)).current, logoY = useRef(new Animated.Value(0)).current, logoS = useRef(new Animated.Value(1)).current, logoFade = useRef(new Animated.Value(1)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);

  const W = Math.min(width * 0.8, 340), H = W * 150 / 320;
  const onPlate = (170 / 320) * W / LOGO_W; // logo fits the box side of the truck
  // The truck stops centered; the logo slides a little left onto its box side (113, 56 in the 320x150 drawing).
  const truckLeft = (width - W) / 2, truckTop = height / 2 - (56 / 150) * H, plateDX = truckLeft + (113 / 320) * W - width / 2;

  useEffect(() => {
    if (!ready) return;
    let live = true;
    Promise.all([AsyncStorage.getItem(SEEN).catch(() => '1'), AccessibilityInfo.isReduceMotionEnabled().catch(() => false)]).then(([seen, still]) => {
      if (!live) return;
      AsyncStorage.setItem(SEEN, '1').catch(() => {});
      const toHeader = session?.role !== 'mover'; // movers land on their dashboard, which has its own header
      const settle = (d: number) => toHeader
        ? Animated.parallel([
            Animated.timing(logoX, { toValue: 16 + HEADER_W / 2 - width / 2, duration: d, easing: inOut, useNativeDriver: true }),
            Animated.timing(logoY, { toValue: top + 28 - height / 2, duration: d, easing: inOut, useNativeDriver: true }),
            Animated.timing(logoS, { toValue: HEADER_W / LOGO_W, duration: d, easing: inOut, useNativeDriver: true }),
          ])
        : Animated.timing(logoFade, { toValue: 0, duration: d * 0.7, useNativeDriver: true });
      const reveal = (d: number, delay = 0) => Animated.timing(bg, { toValue: 0, duration: d, delay, easing: Easing.out(Easing.quad), useNativeDriver: true });
      if (still) anim.current = Animated.parallel([reveal(300), Animated.timing(logoFade, { toValue: 0, duration: 300, useNativeDriver: true })]);
      else if (seen) anim.current = Animated.parallel([settle(560), reveal(380, 220)]);
      else {
        setTruck(true);
        anim.current = Animated.sequence([
          Animated.parallel([
            Animated.timing(truckX, { toValue: 0, duration: 650, easing: out, useNativeDriver: true }),
            Animated.timing(logoS, { toValue: onPlate, duration: 450, delay: 200, easing: inOut, useNativeDriver: true }),
            Animated.timing(logoX, { toValue: plateDX, duration: 450, delay: 200, easing: inOut, useNativeDriver: true }),
          ]),
          Animated.delay(350),
          Animated.parallel([
            Animated.timing(truckFade, { toValue: 0, duration: 260, useNativeDriver: true }),
            settle(550), reveal(400, 150),
          ]),
        ]);
        setTimeout(() => { if (live && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }, 650);
      }
      anim.current.start(() => live && setGone(true));
    });
    return () => { live = false; };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (gone) return null;
  const skip = () => { anim.current?.stop(); Animated.parallel([reveal(160), Animated.timing(logoFade, { toValue: 0, duration: 160, useNativeDriver: true })]).start(() => setGone(true)); };
  function reveal(d: number) { return Animated.timing(bg, { toValue: 0, duration: d, useNativeDriver: true }); }
  return <Pressable accessibilityLabel="PackRocket" accessibilityHint="Tap to skip" onPress={skip} style={StyleSheet.absoluteFill}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.green, opacity: bg }]} />
    {truck && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: truckLeft, top: truckTop, width: W, height: H, opacity: truckFade, transform: [{ translateX: truckX }] }}><Art name="truck" w={W} h={H} color={C.night} /></Animated.View>}
    {/* White logo on green, crossfading to the dark logo as the green gives way to the white home screen. */}
    {(['../../assets/logo.png', 'dark'] as const).map((k) => <Animated.Image key={k} source={k === 'dark' ? require('../../assets/logo-dark.png') : require('../../assets/logo.png')} resizeMode="contain" style={{ position: 'absolute', left: width / 2 - LOGO_W / 2, top: height / 2 - LOGO_H / 2, width: LOGO_W, height: LOGO_H, opacity: Animated.multiply(logoFade, k === 'dark' ? bg.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) : bg), transform: [{ translateX: logoX }, { translateY: logoY }, { scale: logoS }] }} />)}
  </Pressable>;
}
