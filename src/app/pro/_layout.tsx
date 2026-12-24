import { Redirect, Tabs } from 'expo-router';
import { Alert } from 'react-native';
import { hasUnsaved, setUnsaved } from '../../lib/unsaved';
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
  // Leaving the profile editor with unsaved changes asks first.
  const listeners = ({ navigation, route }: { navigation: any; route: { name: string } }) => ({
    tabPress: (e: { preventDefault: () => void }) => {
      if (route.name === 'listing' || !hasUnsaved()) return;
      e.preventDefault();
      Alert.alert('Leave without saving?', 'Your profile changes aren\'t saved yet.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: () => { setUnsaved(false); navigation.navigate(route.name); } }]);
    },
  });
  return <Tabs tabBar={(p) => <TabBar {...p} icons={ICONS} />} screenListeners={listeners} screenOptions={{ headerShown: false, sceneStyle: { paddingBottom: space, backgroundColor: '#fff' } }}>
    <Tabs.Screen name="index" options={{ title: 'Requests' }} />
    <Tabs.Screen name="chats" options={{ title: 'Messages' }} />
    <Tabs.Screen name="listing" options={{ title: 'My profile' }} />
  </Tabs>;
}

// If any mover screen fails while drawing, show this instead of a broken screen: retry, or sign out.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return <MoverTrouble message={`Something on this screen didn't load. (${error.message})`} retry={() => { retry(); }} />;
}
