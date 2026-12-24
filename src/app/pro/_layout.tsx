import { onUnreadChange } from '../../lib/badge';
import { Redirect, Tabs } from 'expo-router';
import { Alert } from 'react-native';
import { hasUnsaved, setUnsaved } from '../../lib/unsaved';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import type { IconName } from '../../ui/icons';
import { MoverTrouble } from '../../ui/moverExit';
import { TabBar, useTabSpace } from '../../ui/TabBar';

// New requests the mover hasn't opened yet, for the Requests tab badge. Checked every 30 seconds
// and whenever the app comes back to the front.
function useUnread(on: boolean) {
  const [n, setN] = useState({ requests: 0, messages: 0 });
  useEffect(() => {
    if (!on) { setN({ requests: 0, messages: 0 }); return; }
    const check = () => call<{ requests: number; messages?: number }>('/api/mover/unread').then((r) => setN({ requests: r.requests ?? 0, messages: r.messages ?? 0 })).catch(() => {});
    check(); const t = setInterval(check, 30000), sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); }), off = onUnreadChange(check);
    return () => { clearInterval(t); sub.remove(); off(); };
  }, [on]);
  return n;
}
const ICONS: Record<string, IconName> = { index: 'home', requests: 'deck', calendar: 'cal', chats: 'chat', listing: 'user' };
// The mover side of the app. Only a signed-in mover gets here.
export default function ProLayout() {
  const { ready, session } = useAuth(), space = useTabSpace(), unread = useUnread(ready && session?.role === 'mover' && session.accessToken !== DEMO_TOKEN);
  if (!ready) return null;
  if (session?.role !== 'mover') return <Redirect href="/" />;
  // Leaving the profile editor with unsaved changes asks first.
  const listeners = ({ navigation, route }: { navigation: any; route: { name: string } }) => ({
    tabPress: (e: { preventDefault: () => void }) => {
      if (route.name === 'listing' || !hasUnsaved()) return;
      e.preventDefault();
      Alert.alert('Leave without saving?', 'Your profile changes aren\'t saved yet.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: () => { setUnsaved(false); navigation.navigate(route.name); } }]);
    },
  });
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} badges={{ requests: unread.requests, chats: unread.messages }} />} screenListeners={listeners} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#fff' } }}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="requests" options={{ title: 'Requests' }} />
    <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
    <Tabs.Screen name="chats" options={{ title: 'Messages' }} />
    <Tabs.Screen name="listing" options={{ title: 'My profile' }} />
  </Tabs>;
}

// If any mover screen fails while drawing, show this instead of a broken screen: retry, or sign out.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return <MoverTrouble message={`Something on this screen didn't load. (${error.message})`} retry={() => { retry(); }} />;
}
