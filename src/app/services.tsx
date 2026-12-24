import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SERVICES } from '../lib/services';
import { Art, back, H, Icon, Round, T, useTopGap } from '../ui/kit';
import { C } from '../ui/theme';

// Every service, from the same list movers pick from. Picking one shows the movers who offer it.
export default function Services() {
  const topGap = useTopGap(20);
  const pick = (id: string) => { back(); setTimeout(() => router.navigate({ pathname: '/movers', params: { service: id } }), 0); };
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 8 }}><H size={26}>What do you need?</H><Round icon="close" label="Close" onPress={back} /></View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
      {SERVICES.map((s) => <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Find movers for ${s.label.toLowerCase()}`} onPress={() => pick(s.id)}
        style={({ pressed }) => ({ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: C.line, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ width: 52, height: 44, alignItems: 'center', justifyContent: 'center' }}><Art name={s.art} w={52} h={40} /></View>
        <T bold style={{ flex: 1 }}>{s.label}</T>
        <Icon name="chev" color={C.mut} />
      </Pressable>)}
    </ScrollView>
  </View>;
}
