import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../lib/auth';
import type { IconName } from '../../ui/icons';
import { TabBar } from '../../ui/TabBar';

const ICONS: Record<string, IconName> = { index: 'home', movers: 'deck', items: 'box', moves: 'truck', inbox: 'chat' };
export default function TabLayout() {
  const { ready, session } = useAuth();
  if (!ready) return null;
  if (session?.role === 'mover') return <Redirect href="/pro" />;
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} />} screenOptions={{ headerShown: false }}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="movers" options={{ title: 'Movers' }} />
    <Tabs.Screen name="items" options={{ title: 'My stuff' }} />
    <Tabs.Screen name="moves" options={{ title: 'Moves' }} />
    <Tabs.Screen name="inbox" options={{ title: 'Messages' }} />
  </Tabs>;
}
