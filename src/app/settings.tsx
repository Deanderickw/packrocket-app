import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../lib/links';
import { useStore } from '../lib/store';
import { ErrorLine } from '../ui/form';
import { back, Btn, H, Icon, Round, Segments, T } from '../ui/kit';
import { C } from '../ui/theme';

const Link = ({ title, onPress }: { title: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderColor: C.line }}><T bold style={{ flex: 1 }}>{title}</T><Icon name="chev" size={20} /></Pressable>;
const SIDES = ['Moving', 'Mover'] as const;
export default function Settings() {
  const s = useStore(), a = useAuth(), [place, setPlace] = useState(s.place), [err, setErr] = useState('');
  const del = () => {
    const run = async () => { try { await a.deleteAccount(); router.dismissAll(); router.replace('/'); } catch (e: any) { setErr(e.message); } };
    if (Platform.OS === 'web') return run();
    Alert.alert('Delete your account?', `Your requests and messages are removed${a.account?.mover ? ', your mover profile comes off PackRocket,' : ''} and you are signed out. This cannot be undone.`, [{ text: 'Keep my account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: run }]);
  };
  const side = async (x: (typeof SIDES)[number]) => {
    setErr('');
    try { await a.switchTo(x === 'Mover' ? 'mover' : 'customer'); router.dismissAll(); router.replace(x === 'Mover' ? '/pro' : '/'); } catch (e: any) { setErr(e.message); }
  };
  const real = a.session && a.session.accessToken !== 'demo-mover';
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: 22, gap: 18, paddingBottom: 40 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><H size={30}>Profile</H><Round icon="close" label="Close" onPress={back} /></View>
    {real ? <View style={{ backgroundColor: C.fill, borderRadius: 18, padding: 16, gap: 12 }}>
        <View><T bold>{a.session!.name || 'Signed in'}</T><T size={15} color={C.mut}>{a.session!.email}</T></View>
        {a.account?.mover ? <View style={{ gap: 6 }}><T size={14} bold color={C.mut}>Show me</T><View style={{ backgroundColor: '#fff', borderRadius: 14 }}><Segments options={SIDES} value={a.session!.role === 'mover' ? 'Mover' : 'Moving'} onChange={side} /></View><T size={14} color={C.mut}>One account for both. {a.account.mover.business} is {a.account.mover.status === 'live' ? 'live on PackRocket' : a.account.mover.status === 'in_review' ? 'being reviewed' : 'not listed'}.</T></View>
          : <Pressable accessibilityRole="button" onPress={() => router.push('/join')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 14, padding: 14 }}><Icon name="truck" color={C.green} /><View style={{ flex: 1 }}><T bold>Run a moving business?</T><T size={14} color={C.mut}>Add a free mover profile to this account.</T></View><Icon name="chev" size={20} /></Pressable>}
      </View>
      : <View style={{ gap: 10 }}><T color={C.mut}>Sign in to ask movers for a price and keep your requests in one place. What you've planned so far comes with you.</T><Btn title="Sign in or create an account" onPress={() => router.push('/auth')} /></View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}><T bold>Try with sample movers</T><T size={15} color={C.mut}>Pretend movers and a pretend booking, so you can see every step. Nothing leaves your phone.</T></View><Switch accessibilityLabel="Try with sample movers" value={s.demo} onValueChange={s.setDemo} trackColor={{ true: C.green, false: '#CBD7D0' }} /></View>
    {!s.demo && <View style={{ gap: 8 }}><T bold>Where are you moving from?</T><TextInput accessibilityLabel="City and state" value={place} onChangeText={setPlace} placeholder="City, State" placeholderTextColor={C.mut} style={{ height: 50, borderRadius: 14, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 14, fontSize: 16, color: C.ink }} /><View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Find movers here" disabled={!place.trim()} onPress={() => { s.search(place.trim()); back(); }} style={{ flex: 1 }} />{!!s.place && <Btn kind="soft" title="Show all" onPress={() => { setPlace(''); s.search(''); back(); }} />}</View></View>}
    <View><Link title="Safety and trust" onPress={() => router.push('/safety')} /><Link title="Terms of Service" onPress={() => Linking.openURL(TERMS_URL)} /><Link title="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} /><Link title="Get help" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
      {!a.session && <><Link title="I'm a mover, join free" onPress={() => router.push('/join')} /><Link title="See the mover side with samples" onPress={async () => { await a.tryMover(); router.dismissAll(); router.replace('/pro'); }} /></>}
      {s.blocked.length > 0 && <Link title={`Unblock ${s.blocked.length} ${s.blocked.length === 1 ? 'mover' : 'movers'}`} onPress={s.unblockAll} />}</View>
    <ErrorLine text={err} />
    {real && <View style={{ gap: 6 }}><Btn kind="soft" title="Sign out" onPress={() => { a.signOut(); back(); }} /><Pressable accessibilityRole="button" onPress={del} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.red} style={{ textAlign: 'center' }}>Delete my account</T></Pressable></View>}
  </ScrollView>;
}
