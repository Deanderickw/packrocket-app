import { onUnreadChange } from '../../lib/badge';
import { Redirect, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { call } from '../../lib/api';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { useAuth } from '../../lib/auth';
import type { IconName } from '../../ui/icons';
import { TabBar, useTabSpace } from '../../ui/TabBar';

const ICONS: Record<string, IconName> = { index: 'home', movers: 'deck', items: 'box', moves: 'truck', inbox: 'chat' };
// Unread messages from movers, for the badge on Messages. Checked every 30 seconds and on return to the app.
function useUnreadMessages(on: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) { setN(0); return; }
    const check = () => call<{ messages: number }>('/api/customer/unread').then((r) => setN(r.messages ?? 0)).catch(() => {});
    check(); const t = setInterval(check, 30000), sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); }), off = onUnreadChange(check);
    return () => { clearInterval(t); sub.remove(); off(); };
  }, [on]);
  return n;
}
export default function TabLayout() {
  const { ready, session } = useAuth(), space = useTabSpace(), unread = useUnreadMessages(ready && session?.role === 'customer' && session.accessToken !== DEMO_TOKEN);
  if (!ready) return null;
  if (session?.role === 'mover') return <Redirect href="/pro" />;
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} badges={{ inbox: unread }} />} screenOptions={{ headerShown: false, sceneStyle: { paddingBottom: space, backgroundColor: '#fff' } }}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    {/* Movers handles its own bottom room, so the map can run under the bar. */}
    <Tabs.Screen name="movers" options={{ title: 'Movers', sceneStyle: { paddingBottom: 0, backgroundColor: '#fff' } }} />
    <Tabs.Screen name="items" options={{ title: 'My stuff' }} />
    <Tabs.Screen name="moves" options={{ title: 'Moves' }} />
    <Tabs.Screen name="inbox" options={{ title: 'Messages' }} />
  </Tabs>;
}
