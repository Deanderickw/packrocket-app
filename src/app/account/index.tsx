import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../../lib/links';
import { ErrorLine } from '../../ui/form';
import { T } from '../../ui/kit';
import { useMoverSignOut } from '../../ui/moverExit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Settings. A customer and a mover each see only their own pages. Sign out is always here,
// even when nothing else on the page could load.
export default function Settings() {
  const a = useAuth(), moverOut = useMoverSignOut(), [err, setErr] = useState(''), mover = a.session?.role === 'mover', sample = a.session?.accessToken === DEMO_TOKEN;
  const go = (p: string) => () => router.push(p as never);
  const signOut = async () => {
    if (mover && !sample) return moverOut(); // back to the mover sign-in sheet, as before
    await a.signOut(); if (router.canDismiss()) router.dismissAll(); router.replace('/');
  };
  const del = () => {
    const run = async () => { try { await a.deleteAccount(); if (router.canDismiss()) router.dismissAll(); router.replace('/'); } catch (e: any) { setErr(e.message); } };
    if (Platform.OS === 'web') return run();
    Alert.alert('Delete your account?', `Your sign-in, settings and saved addresses are removed${mover ? ', and your mover profile comes off PackRocket' : ''}. Booking and payment records are kept for support and disputes. This cannot be undone.`, [{ text: 'Keep my account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: run }]);
  };
  if (!a.session) return <Screen title="Settings"><T color={C.mut}>Sign in to change your settings.</T></Screen>;
  if (sample) return <Screen title="Settings"><T color={C.mut}>This is the sample mover. Nothing here is a real account.</T><Group><Row title="Leave the sample" onPress={signOut} /></Group></Screen>;
  return <Screen title="Settings">
    <T color={C.mut} style={{ marginTop: -10 }}>{mover ? 'Mover account' : 'Customer account'}</T>
    <Group title="Account">
      <Row icon="user" title="Personal information" sub="Your name" onPress={go('/account/personal')} />
      {mover && <Row icon="truck" title="Business information" sub="Business name" onPress={go('/account/business')} />}
      <Row icon="mail" title="Email address" sub={a.session.email} onPress={go('/account/email')} />
      <Row icon="phone" title="Phone number" onPress={go('/account/phone')} />
      <Row icon="lock" title="Change password" onPress={go('/change-password')} />
      {mover && <Row icon="shield" title="Business verification" sub="Approval and verified badge" onPress={go('/account/verification')} />}
      {!mover && <Row icon="pin" title="Saved addresses" onPress={go('/account/addresses')} />}
      {!mover && <Row icon="clock" title="Booking history" onPress={() => { if (router.canDismiss()) router.dismissAll(); router.navigate('/(tabs)/moves'); }} />}
    </Group>
    <Group title="Notifications and messages">
      <Row icon="bell" title="Notification preferences" sub="Push and email, by kind" onPress={go('/account/notifications')} />
      <Row icon="chat" title="Messaging preferences" sub="Previews and read receipts" onPress={go('/account/messaging')} />
    </Group>
    <Group title="Privacy and help">
      <Row icon="shield" title="Privacy and security" sub="How you sign in, who sees what" onPress={go('/account/privacy')} />
      <Row icon="help" title="Help and support" sub={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
      <Row icon="doc" title="Terms and Conditions" onPress={() => Linking.openURL(TERMS_URL)} />
      <Row icon="doc" title="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} />
    </Group>
    <ErrorLine text={err} />
    <Group>
      <Row title="Sign out" onPress={signOut} />
      <Row title="Delete account" danger onPress={del} />
    </Group>
  </Screen>;
}
