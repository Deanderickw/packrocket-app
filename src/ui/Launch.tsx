import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { Art } from './kit';
import { setLanded } from './launchState';
import { C } from './theme';

// The opening moment. The iOS launch screen is plain brand green, and this picks up from it:
// the truck rolls in with the PackRocket logo already on its side, stops, and the logo lifts off the
// truck into its place in the top-left corner of home. The home logo stays hidden until this one lands,
// then they swap in the same frame, so there is only ever one logo on screen.
// First launch takes about 1.7s; later launches run quicker (about 1.1s). Reduce Motion: a short fade.
const SEEN = 'packrocket.launched';
const LOGO_W = 236, LOGO_H = 59, HEADER_W = 112, HEADER_H = 28; // home draws the logo 112 x 28 at (16, top + 6 + 8)
// The truck's roll-in is longer, so it eases in on a gentler curve that keeps moving until it parks.
const out = Easing.bezier(0.22, 1, 0.36, 1), rollIn = Easing.bezier(0.33, 1, 0.68, 1), inOut = Easing.bezier(0.65, 0, 0.35, 1);

export function Launch() {
  const { ready, session } = useAuth(), { width, height } = useWindowDimensions(), { top } = useSafeAreaInsets();
  const [gone, setGone] = useState(false);
  const W = Math.min(width * 0.8, 340), H = W * 150 / 320;
  const onPlate = (170 / 320) * W / LOGO_W; // the logo fits the box side of the truck
  // The truck stops centered. The logo sits on its box side (113, 56 in the 320x150 drawing).
  const truckLeft = (width - W) / 2, truckTop = height / 2 - (56 / 150) * H, plateDX = truckLeft + (113 / 320) * W - width / 2;

  const bg = useRef(new Animated.Value(1)).current, truckX = useRef(new Animated.Value(-width * 1.2)).current, truckFade = useRef(new Animated.Value(1)).current;
  const logoX = useRef(new Animated.Value(plateDX)).current, logoY = useRef(new Animated.Value(0)).current, logoS = useRef(new Animated.Value(onPlate)).current, logoFade = useRef(new Animated.Value(1)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null), done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; setLanded(); setGone(true); }; // swap logos in one frame

  useEffect(() => {
    if (!ready) return;
    let live = true;
    Promise.all([AsyncStorage.getItem(SEEN).catch(() => '1'), AccessibilityInfo.isReduceMotionEnabled().catch(() => false)]).then(([seen, still]) => {
      if (!live) return;
      AsyncStorage.setItem(SEEN, '1').catch(() => {});
      const toHeader = session?.role !== 'mover'; // movers land on their dashboard, which has no logo in the corner
      if (still) {
        setLanded();
        anim.current = Animated.timing(bg, { toValue: 0, duration: 300, useNativeDriver: true });
        Animated.timing(truckFade, { toValue: 0, duration: 200, useNativeDriver: true }).start();
        Animated.timing(logoFade, { toValue: 0, duration: 200, useNativeDriver: true }).start();
        anim.current.start(() => live && finish());
        return;
      }
      const roll = seen ? 1450 : 1650, hold = seen ? 150 : 320, fly = seen ? 480 : 560;
      // The logo flies from the truck to the corner. The green fades out underneath it as it goes.
      const lift = toHeader
        ? Animated.parallel([
            Animated.timing(logoX, { toValue: 16 + HEADER_W / 2 - width / 2, duration: fly, easing: inOut, useNativeDriver: true }),
            Animated.timing(logoY, { toValue: top + 14 + HEADER_H / 2 - height / 2, duration: fly, easing: inOut, useNativeDriver: true }),
            Animated.timing(logoS, { toValue: HEADER_W / LOGO_W, duration: fly, easing: inOut, useNativeDriver: true }),
            Animated.timing(truckFade, { toValue: 0, duration: fly * 0.45, useNativeDriver: true }),
            Animated.timing(bg, { toValue: 0, duration: fly * 0.8, delay: fly * 0.2, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          ])
        : Animated.parallel([
            Animated.timing(logoFade, { toValue: 0, duration: fly * 0.6, useNativeDriver: true }),
            Animated.timing(truckFade, { toValue: 0, duration: fly * 0.6, useNativeDriver: true }),
            Animated.timing(bg, { toValue: 0, duration: fly, useNativeDriver: true }),
          ]);
      anim.current = Animated.sequence([
        Animated.timing(truckX, { toValue: 0, duration: roll, easing: rollIn, useNativeDriver: true }),
        Animated.delay(hold),
        lift,
      ]);
      setTimeout(() => { if (live && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }, roll);
      anim.current.start(() => live && finish());
    });
    return () => { live = false; };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (gone) return null;
  const skip = () => { anim.current?.stop(); finish(); };
  return <Pressable accessibilityLabel="PackRocket" accessibilityHint="Tap to skip" onPress={skip} style={StyleSheet.absoluteFill}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.green, opacity: bg }]} />
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: truckLeft, top: truckTop, width: W, height: H, opacity: truckFade, transform: [{ translateX: truckX }] }}><Art name="truck" w={W} h={H} color={C.night} /></Animated.View>
    {/* The logo rides with the truck (truckX) until the truck stops, then flies on its own (logoX/logoY). */}
    <Animated.Image source={require('../../assets/logo.png')} resizeMode="contain" style={{ position: 'absolute', left: width / 2 - LOGO_W / 2, top: height / 2 - LOGO_H / 2, width: LOGO_W, height: LOGO_H, opacity: logoFade, transform: [{ translateX: Animated.add(truckX, logoX) }, { translateY: logoY }, { scale: logoS }] }} />
  </Pressable>;
}
