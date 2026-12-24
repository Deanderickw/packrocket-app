import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../../lib/links';
import { ErrorLine } from '../../ui/form';
import { back, T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Settings, separate for a customer account and a mover account. Sign out is always here,
// even if nothing else on the page could load.
export default function Settings() {
  const a = useAuth(), [err, setErr] = useState(''), mover = a.session?.role === 'mover', sample = a.session?.accessToken === DEMO_TOKEN;
  const go = (p: string) => router.push(p as never);
  const signOut = async () => { await a.signOut(); router.dismissAll(); router.replace(mover ? { pathname: '/auth', params: { as: 'mover' } } : '/'); };
  const del = () => {
    const run = async () => { try { await a.deleteAccount(); router.dismissAll(); router.replace('/'); } catch (e: any) { setErr(e.message); } };
    if (Platform.OS === 'web') return run();
    Alert.alert('Delete your account?', `Your sign-in is removed${mover ? ' and your mover profile comes off PackRocket' : ''}. Booking and payment records are kept for support and disputes. This cannot be undone.`, [{ text: 'Keep my account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: run }]);
  };
  if (!a.session) return <Screen title="Settings" onBack={back}><T color={C.mut}>Sign in to change your settings.</T></Screen>;
  return <Screen title="Settings">
    <T color={C.mut} style={{ marginTop: -10 }}>{a.session.email}{mover ? ' · Mover account' : ''}</T>
    <Group title="Account">
      <Row icon="user" title={mover ? 'Account and business' : 'Personal information'} sub="Name and phone" onPress={sample ? undefined : () => go('/account/personal')} />
      <Row icon="mail" title="Email" sub={a.session.email} onPress={() => go('/account/personal')} />
      <Row icon="lock" title="Change password" onPress={sample ? undefined : () => router.push('/change-password')} />
      {mover && <Row icon="shield" title="Business verification" sub="Approval and verified badge" onPress={sample ? undefined : () => go('/account/verification')} />}
      {!mover && <Row icon="pin" title="Saved addresses" onPress={() => go('/account/addresses')} />}
      {!mover && <Row icon="clock" title="Booking history" onPress={() => { router.dismissAll(); router.navigate('/(tabs)/moves'); }} />}
    </Group>
    <Group title="Notifications and messages">
      <Row icon="bell" title="Notifications" sub="Push and email, by kind" onPress={sample ? undefined : () => go('/account/notifications')} />
      <Row icon="chat" title="Messaging" sub="Previews and read receipts" onPress={sample ? undefined : () => go('/account/messaging')} />
    </Group>
    <Group title="Privacy and help">
      <Row icon="shield" title="Privacy and security" sub="How you sign in, blocked accounts" onPress={() => go('/account/privacy')} />
      <Row icon="help" title="Help and support" sub={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
      <Row icon="shield" title="Safety and trust" onPress={() => router.push('/safety')} />
      <Row icon="doc" title="Terms of Service" onPress={() => Linking.openURL(TERMS_URL)} />
      <Row icon="doc" title="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} />
    </Group>
    <ErrorLine text={err} />
    <Group>
      <Row title="Sign out" onPress={signOut} />
      {!sample && <Row title="Delete account" danger onPress={del} />}
    </Group>
  </Screen>;
}
