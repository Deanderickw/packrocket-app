import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../lib/auth';
import type { IconName } from '../../ui/icons';
import { TabBar, useTabSpace } from '../../ui/TabBar';

const ICONS: Record<string, IconName> = { index: 'home', movers: 'deck', items: 'box', moves: 'truck', inbox: 'chat' };
export default function TabLayout() {
  const { ready, session } = useAuth(), space = useTabSpace();
  if (!ready) return null;
  if (session?.role === 'mover') return <Redirect href="/pro" />;
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} />} screenOptions={{ headerShown: false, sceneStyle: { paddingBottom: space, backgroundColor: '#fff' } }}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    {/* Movers handles its own bottom room, so the map can run under the bar. */}
    <Tabs.Screen name="movers" options={{ title: 'Movers', sceneStyle: { paddingBottom: 0, backgroundColor: '#fff' } }} />
    <Tabs.Screen name="items" options={{ title: 'My stuff' }} />
    <Tabs.Screen name="moves" options={{ title: 'Moves' }} />
    <Tabs.Screen name="inbox" options={{ title: 'Messages' }} />
  </Tabs>;
}
