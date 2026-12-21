import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../lib/links';
import { back, Btn, H, Icon, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

const STEPS: [string, string, string?][] = [
  ['Check their license or USDOT number', 'Ask for it, then look it up yourself in the FMCSA database.', 'https://safer.fmcsa.dot.gov/CompanySnapshot.aspx'],
  ['Ask for proof of insurance', 'A legitimate mover can give you a certificate of insurance when you ask.'],
  ['Read reviews carefully', 'Look for patterns in recent reviews, not just the star average.'],
  ['Get everything in writing', 'Confirm the price, the date and damage coverage before move day.'],
];
export default function Safety() {
  const { top } = useSafeAreaInsets();
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingBottom: 40 }}>
    <View style={{ backgroundColor: C.night, paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: 26 }}><Round icon="back" label="Back" bg="#fff" onPress={back} /><H size={34} color="#fff" style={{ marginTop: 18 }}>Safety and trust</H><T color="#C9DBD0" style={{ marginTop: 8 }}>How to check a mover before you book.</T></View>
    <View style={{ padding: 20, gap: 12 }}>
      <H>What PackRocket does</H>
      <T>PackRocket helps you find and compare local movers. Licensing, insurance and other credentials are the mover's to provide and yours to confirm. Any agreement for a move is between you and the mover you choose.</T>
      <H style={{ marginTop: 14 }}>About insurance on profiles</H>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="shield" color={C.green} /><T style={{ flex: 1 }}><T bold>Insured</T> means the mover told us they carry insurance.</T></View>
        <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="shield" color={C.mut} /><T style={{ flex: 1 }}><T bold>Shares proof on request</T> means they'll show it when you ask, or when they arrive.</T></View>
      </View>
      <T color={C.mut}>PackRocket doesn't check either one. Ask for a certificate before move day.</T>
      <H style={{ marginTop: 14 }}>How to check a mover</H>
      {STEPS.map(([t, b, url], i) => <View key={t} style={{ flexDirection: 'row', gap: 14, marginTop: 6 }}><View style={{ width: 30, height: 30, borderRadius: 30, backgroundColor: C.night, alignItems: 'center', justifyContent: 'center' }}><T size={14} bold color="#fff">{i + 1}</T></View><View style={{ flex: 1 }}><T bold>{t}</T><T color={C.mut}>{b}</T>{url && <T bold color={C.green} onPress={() => Linking.openURL(url)} style={{ marginTop: 4 }}>Open the FMCSA lookup</T>}</View></View>)}
      <View style={{ gap: 10, marginTop: 20 }}><Btn kind="soft" title="Terms of Service" onPress={() => Linking.openURL(TERMS_URL)} /><Btn kind="soft" title="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} /></View>
      <T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 8 }}>Questions? Email {SUPPORT_EMAIL}</T>
    </View></ScrollView>;
}
