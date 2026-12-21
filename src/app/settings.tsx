import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../lib/links';
import { useStore } from '../lib/store';
import { ErrorLine } from '../ui/form';
import { back, Btn, H, Icon, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

const Link = ({ title, onPress }: { title: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderColor: C.line }}><T bold style={{ flex: 1 }}>{title}</T><Icon name="chev" size={20} /></Pressable>;
export default function Settings() {
  const s = useStore(), a = useAuth(), [place, setPlace] = useState(s.place), [err, setErr] = useState('');
  const del = () => {
    const run = async () => { try { await a.deleteAccount(); back(); } catch (e: any) { setErr(e.message); } };
    if (Platform.OS === 'web') return run();
    Alert.alert('Delete your account?', 'Your requests and messages are removed and you are signed out. This cannot be undone.', [{ text: 'Keep my account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: run }]);
  };
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: 22, gap: 18, paddingBottom: 40 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><H size={30}>Profile</H><Round icon="close" label="Close" onPress={back} /></View>
    {a.session ? <View style={{ backgroundColor: C.fill, borderRadius: 18, padding: 16, gap: 2 }}><T bold>{a.session.name || 'Signed in'}</T><T size={15} color={C.mut}>{a.session.email}</T></View>
      : <View style={{ gap: 10 }}><T color={C.mut}>Sign in to ask real movers for a price and keep your requests in one place.</T><Btn title="Sign in or create an account" onPress={() => router.push({ pathname: '/auth', params: { role: 'customer' } })} /></View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}><T bold>Demo mode</T><T size={15} color={C.mut}>Sample movers and a pretend booking, so you can try every step. Turn it off to use real movers on PackRocket.</T></View><Switch accessibilityLabel="Demo mode" value={s.demo} onValueChange={s.setDemo} trackColor={{ true: C.green, false: '#CBD7D0' }} /></View>
    {!s.demo && <View style={{ gap: 8 }}><T bold>Where are you moving from?</T><TextInput accessibilityLabel="City and state" value={place} onChangeText={setPlace} placeholder="City, State" placeholderTextColor={C.mut} style={{ height: 50, borderRadius: 14, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 14, fontSize: 16, color: C.ink }} /><Btn title="Find movers here" disabled={!place.trim()} onPress={() => { s.search(place.trim()); back(); }} /></View>}
    <View><Link title="Safety and trust" onPress={() => router.push('/safety')} /><Link title="Terms of Service" onPress={() => Linking.openURL(TERMS_URL)} /><Link title="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} /><Link title="Get help" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} /><Link title="I'm a mover" onPress={() => router.push({ pathname: '/auth', params: { role: 'mover' } })} />{!a.session && <Link title="See the mover side with samples" onPress={async () => { await a.tryMover(); router.dismissAll(); router.replace('/pro'); }} />}</View>
    <ErrorLine text={err} />
    {a.session && <View style={{ gap: 6 }}><Btn kind="soft" title="Sign out" onPress={() => { a.signOut(); back(); }} /><Pressable accessibilityRole="button" onPress={del} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.red} style={{ textAlign: 'center' }}>Delete my account</T></Pressable></View>}
  </ScrollView>;
}
