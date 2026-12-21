import { useState } from 'react';
import { ScrollView, Switch, TextInput, View } from 'react-native';
import { useStore } from '../lib/store';
import { back, Btn, H, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function Settings() {
  const s = useStore(), [place, setPlace] = useState(s.place);
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 20, paddingTop: 22, gap: 18 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><H size={30}>Profile</H><Round icon="close" label="Close" onPress={back} /></View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}><T bold>Demo mode</T><T size={15} color={C.mut}>Sample movers and a pretend booking, so you can try every step. Turn it off to browse real movers on PackRocket.</T></View><Switch accessibilityLabel="Demo mode" value={s.demo} onValueChange={s.setDemo} trackColor={{ true: C.green, false: '#CBD7D0' }} /></View>
    {!s.demo && <View style={{ gap: 8 }}><T bold>Where are you moving from?</T><TextInput accessibilityLabel="City and state" value={place} onChangeText={setPlace} placeholder="City, State" placeholderTextColor={C.mut} style={{ height: 50, borderRadius: 14, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 14, fontSize: 16, color: C.ink }} /><Btn title="Find movers here" disabled={!place.trim()} onPress={() => { s.search(place.trim()); back(); }} /></View>}
  </ScrollView>;
}
