import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { Icon } from '../../ui/kit';
import type { IconName } from '../../ui/icons';
import { C } from '../../ui/theme';

const icon = (name: IconName) => ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} size={26} />;
// The mover side of the app. Only a signed-in mover gets here.
export default function ProLayout() {
  const { ready, session } = useAuth(), { bottom } = useSafeAreaInsets();
  if (!ready) return null;
  if (session?.role !== 'mover') return <Redirect href="/welcome" />;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.green, tabBarInactiveTintColor: C.mut, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#DCE5DF', height: 62 + bottom, paddingTop: 5 }, tabBarIconStyle: { height: 32 } }}>
    <Tabs.Screen name="index" options={{ title: 'Requests', tabBarIcon: icon('deck') }} />
    <Tabs.Screen name="chats" options={{ title: 'Messages', tabBarIcon: icon('chat') }} />
    <Tabs.Screen name="listing" options={{ title: 'My profile', tabBarIcon: icon('user') }} />
  </Tabs>;
}
