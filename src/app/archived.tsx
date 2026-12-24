import { ScrollView, View } from 'react-native';
import { getSession } from '../lib/api';
import { back, H, Round, useTopGap } from '../ui/kit';
import { Conversations } from '../ui/Conversations';

// Conversations you archived. Unarchive brings one back to Messages.
export default function Archived() {
  const topGap = useTopGap(22);
  const role = getSession()?.role === 'mover' ? 'mover' : 'customer';
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: topGap, paddingBottom: 40 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><H size={30}>Archived</H><Round icon="close" label="Close" onPress={back} /></View>
    <Conversations role={role} archived />
  </ScrollView>;
}
