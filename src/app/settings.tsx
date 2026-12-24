import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { SUPPORT_EMAIL } from '../lib/links';
import { useStore } from '../lib/store';
import { ErrorLine } from '../ui/form';
import { back, Btn, H, Icon, Round, T, useTopGap } from '../ui/kit';
import { C } from '../ui/theme';

const Link = ({ title, onPress }: { title: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderColor: C.line }}><T bold style={{ flex: 1 }}>{title}</T><Icon name="chev" size={20} /></Pressable>;
export default function Settings() {
  const topGap = useTopGap(22);
  const s = useStore(), a = useAuth(), [err] = useState('');
  const real = !!a.session;
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: topGap, gap: 18, paddingBottom: 40 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><H size={30}>Profile</H><View style={{ flexDirection: 'row', gap: 8 }}>{real && <Round icon="gear" label="Settings" onPress={() => router.push('/account')} />}<Round icon="close" label="Close" onPress={back} /></View></View>
    {real ? <View style={{ paddingBottom: 16, borderBottomWidth: 1, borderColor: C.line, gap: 12 }}>
        <View><T bold>{a.session!.name || 'Signed in'}</T><T size={15} color={C.mut}>{a.session!.email}</T></View>
        </View>
      : <View style={{ gap: 10 }}><T color={C.mut}>Sign in to ask movers for a price and keep your requests in one place. What you've planned so far comes with you.</T><Btn title="Sign in or sign up" onPress={() => router.push('/auth')} /></View>}
    {<View style={{ gap: 8 }}><T bold>Where to look for movers</T><T color={C.mut}>{s.place ? `Near ${s.place}` : 'Not set yet'}</T><Btn kind="outline" title="Change where to look" onPress={() => router.push('/place')} /></View>}
    <View>{real && <><Link title="Booking history" onPress={() => { router.dismissAll(); router.navigate('/(tabs)/moves'); }} /><Link title="Settings" onPress={() => router.push('/account')} /></>}
      {!real && <><Link title="Safety and trust" onPress={() => router.push('/safety')} /><Link title="Terms of Service" onPress={() => router.push('/legal/terms')} /><Link title="Privacy Policy" onPress={() => router.push('/legal/privacy')} /><Link title="Get help" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} /></>}
      {!a.session && <><Link title="Mover sign in" onPress={() => router.push({ pathname: '/auth', params: { as: 'mover' } })} /><Link title="Join as a mover" onPress={() => router.push('/join')} /></>}
      {s.blocked.length > 0 && <Link title={`Unblock ${s.blocked.length} ${s.blocked.length === 1 ? 'mover' : 'movers'}`} onPress={s.unblockAll} />}</View>
    <ErrorLine text={err} />
    {real && <Btn kind="soft" title="Sign out" onPress={() => { a.signOut(); back(); }} />}
  </ScrollView>;
}
