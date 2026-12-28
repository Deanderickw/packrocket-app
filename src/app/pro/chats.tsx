import { useTabSpace } from '../../ui/TabBar';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H, Icon, T } from '../../ui/kit';
import { Conversations } from '../../ui/Conversations';
import { C } from '../../ui/theme';

export default function Chats() {
  const { top } = useSafeAreaInsets(), space = useTabSpace();
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34}>Messages</H>
    <Conversations role="mover" />
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}><Icon name="lock" size={18} color={C.mut} /><T size={15} color={C.mut} style={{ flex: 1 }}>Chat opens once a customer connects with you. Until then, answer requests with your price from the Requests tab.</T></View>
  </ScrollView>;
}
