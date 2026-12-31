import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { WIDE } from '../lib/layout';
import { setLanded } from './launchState';

// The opening moment (approved in the prototype). The iOS launch screen is plain white, and this picks up from it:
// a beat of white, the green truck drives in with its wheels turning and its body bouncing on its springs, parks
// with a little dip, the light-green shape and the speed lines settle behind it, the PackRocket logo and tagline
// rise in underneath, then the truck pulls away to the right and the app shows through. About 3.1 s in all.
// Reduce Motion: everything already in place, then a short fade. Tap anywhere to skip.
// It runs once per launch: it lives at the root and never remounts when the app comes back from the background.

// The truck art is one 760 x 460 canvas of layers; the two near wheels are cut out so they can turn.
const ART_W = 760, ART_H = 460;
const WHEELS = [
  { src: require('../../assets/launch/wheel-rear.png'), cx: 237.9, cy: 370.8, rx: 36, ry: 48 },
  { src: require('../../assets/launch/wheel-front.png'), cx: 497.7, cy: 375.1, rx: 39, ry: 50 },
];
const LINES_ORIGIN = 0.187; // the speed lines stretch out from their right end

const T = { drive: 250, driveMs: 900, park: 1150, exit: 2450, exitMs: 540, fade: 2800, fadeMs: 320, still: 1000 };
const ease = { drive: Easing.bezier(0.16, 1, 0.3, 1), rise: Easing.bezier(0.22, 1, 0.36, 1), pop: Easing.bezier(0.22, 1.35, 0.36, 1), away: Easing.bezier(0.55, 0, 0.85, 0.35), settle: Easing.bezier(0.3, 0, 0.3, 1) };
const at = (v: Animated.Value, toValue: number, duration: number, easing: (n: number) => number, delay = 0) =>
  Animated.timing(v, { toValue, duration, easing, delay, useNativeDriver: true });

export function Launch() {
  const { ready } = useAuth(), { width, height } = useWindowDimensions();
  const [gone, setGone] = useState(false), done = useRef(false), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ipad = width >= WIDE;
  // Sizes: the art fills the phone's width (up to 420) or about two thirds of an iPad's.
  const W = Math.round(ipad ? Math.min(width * 0.64, 540) : Math.min(width, 420)), u = W / ART_W, H = ART_H * u;
  const L = Math.round(Math.min(W * 0.72, ipad ? 300 : 250)), D = width / 2 + W / 2 + 60, spin = (D / (48 * u)) * 57.2958;

  const v = useRef({
    drive: new Animated.Value(0), away: new Animated.Value(0), wheel: new Animated.Value(0), bob: new Animated.Value(0), settle: new Animated.Value(0),
    lines: new Animated.Value(0), linesOut: new Animated.Value(0), shape: new Animated.Value(0), shapeOut: new Animated.Value(0),
    logo: new Animated.Value(0), tag: new Animated.Value(0), textOut: new Animated.Value(0), screen: new Animated.Value(1),
  }).current;
  const later = (f: () => void, ms: number) => timers.current.push(setTimeout(f, ms));
  const finish = () => { if (done.current) return; done.current = true; setLanded(); setGone(true); };

  useEffect(() => {
    if (!ready) return; // wait for the saved sign-in, so the right home screen is underneath
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) => {
      if (!live) return;
      if (still) {
        for (const x of [v.drive, v.lines, v.shape, v.logo, v.tag]) x.setValue(1);
        v.wheel.setValue(1);
        later(() => { setLanded(); Animated.timing(v.screen, { toValue: 0, duration: T.fadeMs, useNativeDriver: true }).start(() => live && finish()); }, T.still);
        return;
      }
      Animated.parallel([
        at(v.drive, 1, T.driveMs, ease.drive, T.drive),
        at(v.wheel, 1, T.driveMs, ease.drive, T.drive),
        Animated.sequence([Animated.delay(T.drive), Animated.loop(Animated.sequence([at(v.bob, 1, 130, Easing.inOut(Easing.sin)), at(v.bob, 0, 130, Easing.inOut(Easing.sin))]), { iterations: 3 })]),
        at(v.settle, 1, 620, ease.settle, 880),
        at(v.lines, 1, 1500, Easing.bezier(0.2, 0.8, 0.3, 1), T.drive),
        at(v.shape, 1, 760, ease.pop, 420),
        at(v.logo, 1, 620, ease.rise, 1000),
        at(v.tag, 1, 560, ease.rise, 1220),
      ]).start();
      later(() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }, T.park);
      later(() => Animated.parallel([
        at(v.away, 1, T.exitMs, ease.away),
        at(v.wheel, 2, T.exitMs, ease.away),
        at(v.linesOut, 1, T.exitMs, Easing.in(Easing.quad)),
        at(v.shapeOut, 1, 380, Easing.in(Easing.quad), 90),
        at(v.textOut, 1, 320, Easing.in(Easing.quad), 140),
      ]).start(), T.exit);
      later(() => { setLanded(); Animated.timing(v.screen, { toValue: 0, duration: T.fadeMs, useNativeDriver: true }).start(() => live && finish()); }, T.fade);
    });
    return () => { live = false; timers.current.forEach(clearTimeout); timers.current = []; };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (gone) return null;
  const skip = () => { timers.current.forEach(clearTimeout); timers.current = []; setLanded(); Animated.timing(v.screen, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => finish()); };

  // Motion values
  const truckX = Animated.add(v.drive.interpolate({ inputRange: [0, 1], outputRange: [-D, 0] }), v.away.interpolate({ inputRange: [0, 1], outputRange: [0, D] }));
  const wheelTurn = v.wheel.interpolate({ inputRange: [0, 1, 2], outputRange: [`${-spin}deg`, '0deg', `${spin}deg`] });
  const bobY = v.bob.interpolate({ inputRange: [0, 1], outputRange: [0, -Math.max(1, 2 * u)] });
  const dip = v.settle.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: ['0deg', '0.9deg', '-0.3deg', '0deg'] });
  const linesScale = Animated.add(v.lines.interpolate({ inputRange: [0, 0.2, 0.55, 1], outputRange: [0.4, 1.45, 1.35, 1] }), v.linesOut.interpolate({ inputRange: [0, 1], outputRange: [0, 0.7] }));
  const linesOpacity = v.lines.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] });
  const shapeOpacity = Animated.multiply(v.shape.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), v.shapeOut.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }));
  const shapeScale = v.shape.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const textFade = v.textOut.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const rise = (x: Animated.Value) => ({ opacity: Animated.multiply(x, textFade), transform: [{ translateY: Animated.add(x.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }), v.textOut.interpolate({ inputRange: [0, 1], outputRange: [0, -6] })) }] });
  const layer = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };

  return <Pressable accessibilityRole="button" accessibilityLabel="PackRocket" accessibilityHint="Tap to skip" onPress={skip} style={StyleSheet.absoluteFill}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.screen, { opacity: v.screen, paddingBottom: height * 0.02 }]}>
      <View style={{ width: W, height: H }}>
        <Animated.Image source={require('../../assets/launch/shape.png')} style={[layer, { opacity: shapeOpacity, transformOrigin: '58% 30%', transform: [{ scale: shapeScale }] }]} />
        <Animated.Image source={require('../../assets/launch/shadow.png')} style={[layer, { transform: [{ translateX: truckX }] }]} />
        <Animated.View style={[layer, { transform: [{ translateX: truckX }] }]}>
          <Animated.Image source={require('../../assets/launch/lines.png')} style={[layer, { opacity: linesOpacity, transformOrigin: `${LINES_ORIGIN * 100}% 50%`, transform: [{ scaleX: linesScale }] }]} />
          <Animated.View style={[layer, { transform: [{ translateY: bobY }] }]}>
            <Animated.Image source={require('../../assets/launch/truck.png')} style={[layer, { transformOrigin: '31% 82%', transform: [{ rotate: dip }] }]} />
          </Animated.View>
          {WHEELS.map((w, i) => (
            <View key={i} style={{ position: 'absolute', left: (w.cx - w.rx) * u, top: (w.cy - w.ry) * u, width: 2 * w.rx * u, height: 2 * w.ry * u }}>
              {/* The wheel art is round; squash it back to the drawing's angle, then turn it inside that. */}
              <View style={{ position: 'absolute', left: (w.rx - w.ry) * u, top: 0, width: 2 * w.ry * u, height: 2 * w.ry * u, transform: [{ scaleX: w.rx / w.ry }] }}>
                <Animated.Image source={w.src} style={{ width: '100%', height: '100%', transform: [{ rotate: wheelTurn }] }} />
              </View>
            </View>
          ))}
        </Animated.View>
      </View>
      <Animated.Image source={require('../../assets/launch/logo-green.png')} accessibilityIgnoresInvertColors resizeMode="contain" style={[{ width: L, height: L / 4, marginTop: height * 0.02 }, rise(v.logo)]} />
      <Animated.View style={rise(v.tag)}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.tag, { fontSize: ipad ? 18 : 15, marginTop: ipad ? 14 : 10 }]}>Find trusted movers near you. Rocket fast.</Text>
      </Animated.View>
    </Animated.View>
  </Pressable>;
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  tag: { fontWeight: '500', color: '#4A4F4C', textAlign: 'center', paddingHorizontal: 24, lineHeight: 21 },
});
