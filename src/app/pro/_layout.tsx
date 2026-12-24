import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../lib/auth';
import type { IconName } from '../../ui/icons';
import { MoverTrouble } from '../../ui/moverExit';
import { TabBar, useTabSpace } from '../../ui/TabBar';

const ICONS: Record<string, IconName> = { index: 'deck', chats: 'chat', listing: 'user' };
// The mover side of the app. Only a signed-in mover gets here.
export default function ProLayout() {
  const { ready, session } = useAuth(), space = useTabSpace();
  if (!ready) return null;
  if (session?.role !== 'mover') return <Redirect href="/" />;
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} />} screenOptions={{ headerShown: false, sceneStyle: { paddingBottom: space, backgroundColor: '#fff' } }}>
    <Tabs.Screen name="index" options={{ title: 'Requests' }} />
    <Tabs.Screen name="chats" options={{ title: 'Messages' }} />
    <Tabs.Screen name="listing" options={{ title: 'My profile' }} />
  </Tabs>;
}

// If any mover screen fails while drawing, show this instead of a broken screen: retry, or sign out.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return <MoverTrouble message={`Something on this screen didn't load. (${error.message})`} retry={() => { retry(); }} />;
}
