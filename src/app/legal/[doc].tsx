import { useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRIVACY, TERMS, type Block } from '../../lib/legal';
import { SUPPORT_EMAIL } from '../../lib/links';
import { back, H, Round, T, useTopGap } from '../../ui/kit';
import { C, F } from '../../ui/theme';

const SITE = 'https://packrocket.co';
// Turns **bold**, the website address and the support email into styled, tappable text.
function Rich({ text, size = 16 }: { text: string; size?: number }) {
  const parts = text.split(/(\*\*[^*]+\*\*|https:\/\/packrocket\.co|support@packrocket\.co)/g).filter(Boolean);
  return <T size={size} color={C.ink} style={{ lineHeight: Math.round(size * 1.55) }}>{parts.map((p, i) =>
    p.startsWith('**') ? <Text key={i} style={{ fontFamily: F.h7 }}>{p.slice(2, -2)}</Text>
      : p === SITE ? <Text key={i} accessibilityRole="link" style={{ color: C.green, fontFamily: F.h6 }} onPress={() => Linking.openURL(SITE)}>{p}</Text>
      : p === SUPPORT_EMAIL ? <Text key={i} accessibilityRole="link" style={{ color: C.green, fontFamily: F.h6 }} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>{p}</Text>
      : p)}</T>;
}
const Blocks = ({ blocks }: { blocks: Block[] }) => <View style={{ gap: 10 }}>{blocks.map((b, i) => typeof b === 'string' ? <Rich key={i} text={b} />
  : <View key={i} style={{ gap: 6 }}>{b.map((li, j) => <View key={j} style={{ flexDirection: 'row', gap: 10, paddingRight: 8 }}><T color={C.mut} style={{ lineHeight: 25 }}>•</T><View style={{ flex: 1 }}><Rich text={li} /></View></View>)}</View>)}</View>;

// PackRocket's Privacy Policy and Terms of Service, readable without signing in.
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>(), d = doc === 'terms' ? TERMS : PRIVACY, topGap = useTopGap(), { bottom } = useSafeAreaInsets();
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: topGap, paddingBottom: bottom + 40, gap: 22 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Round icon="back" label="Back" onPress={back} /><H size={28} style={{ flex: 1 }}>{d.title}</H></View>
    <Blocks blocks={d.intro} />
    {d.sections.map((s) => <View key={s.heading} style={{ gap: 10 }}><H size={20}>{s.heading}</H><Blocks blocks={s.blocks} /></View>)}
    <View style={{ gap: 6, borderTopWidth: 1, borderColor: C.line, paddingTop: 16 }}>
      <Rich size={15} text="Questions? Email support@packrocket.co" />
      <Rich size={15} text="PackRocket website: https://packrocket.co" />
    </View>
  </ScrollView>;
}
