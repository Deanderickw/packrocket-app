import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../ui/kit';
import type { IconName } from '../../ui/icons';
import { C } from '../../ui/theme';

const icon = (name: IconName) => ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} size={26} />;
export default function TabLayout() {
  const { bottom } = useSafeAreaInsets(), { ready, session, welcomed } = useAuth();
  if (!ready) return null;
  if (session?.role === 'mover') return <Redirect href="/pro" />;
  if (!welcomed) return <Redirect href="/welcome" />;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.green, tabBarInactiveTintColor: C.mut, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#DCE5DF', height: 62 + bottom, paddingTop: 5 }, tabBarIconStyle: { height: 32 } }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
    <Tabs.Screen name="movers" options={{ title: 'Movers', tabBarIcon: icon('deck') }} />
    <Tabs.Screen name="items" options={{ title: 'My stuff', tabBarActiveTintColor: C.ink, tabBarIcon: () => <View style={{ width: 52, height: 32, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><Icon name="scan" color="#fff" size={24} /></View> }} />
    <Tabs.Screen name="moves" options={{ title: 'Moves', tabBarIcon: icon('truck') }} />
    <Tabs.Screen name="inbox" options={{ title: 'Messages', tabBarIcon: icon('chat') }} />
  </Tabs>;
}
