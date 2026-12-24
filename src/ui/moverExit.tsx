import { router } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { Btn, H, T } from './kit';
import { C } from './theme';

// Signing out of the mover side clears the session and the whole screen history (so Back can't
// reopen the dashboard), then opens mover sign-in, ready for the next login. Closing that sheet
// leaves them on the customer home screen.
export function useMoverSignOut() {
  const a = useAuth();
  return async () => {
    await a.signOut();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
    setTimeout(() => router.push({ pathname: '/auth', params: { as: 'mover' } }), 0);
  };
}

// Shown when part of the mover side can't load. Sign out always works from here, so a
// problem with a profile can never trap someone in the app.
export function MoverTrouble({ message, retry }: { message: string; retry: () => void }) {
  const out = useMoverSignOut();
  return <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 28, gap: 14 }}>
    <H size={24}>We couldn't open your mover profile</H>
    <T color={C.mut}>{message}</T>
    <View style={{ gap: 10, marginTop: 8 }}>
      <Btn title="Try again" onPress={retry} />
      <Btn kind="outline" title="Sign out" onPress={out} />
    </View>
  </View>;
}
