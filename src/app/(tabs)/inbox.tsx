import { useTabSpace } from '../../ui/TabBar';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../lib/store';
import { Conversations } from '../../ui/Conversations';
import { H, Icon, T, Thumb } from '../../ui/kit';
import { C } from '../../ui/theme';

export default function Inbox() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), s = useStore(), mine = s.move.status === 'booked' ? s.mover(s.move.moverId) : undefined;
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34}>Messages</H>
    <Conversations role="customer" />
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}><Icon name="lock" size={18} color={C.mut} /><T size={15} color={C.mut} style={{ flex: 1 }}>Chat opens when you connect with a mover. Your number stays private until then, so nobody can spam you.</T></View>
  </ScrollView>;
}
