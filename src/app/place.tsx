import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { currentPlace } from '../lib/locate';
import { useStore } from '../lib/store';
import { ErrorLine } from '../ui/form';
import { back, Btn, H, Icon, Round, T, useTopGap } from '../ui/kit';
import { C } from '../ui/theme';

// Where to look for movers. It starts at the move's pickup city, and anyone can look somewhere else,
// say for a move they're helping family with, without changing their move details.
export default function Place() {
  const topGap = useTopGap(20);
  const s = useStore(), m = s.move, [text, setText] = useState(s.place), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const here = async () => { if (busy) return; setErr(''); setBusy(true); try { go(await currentPlace()); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const pickup = m.fromCity?.trim() && m.fromState?.trim() ? `${m.fromCity.trim()}, ${m.fromState.trim().toUpperCase()}` : '';
  const go = (p: string) => { s.search(p.trim()); back(); };
  const Row = ({ icon, title, sub, on, onPress }: { icon: 'pin' | 'map'; title: string; sub: string; on: boolean; onPress: () => void }) =>
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: C.line, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} /><View style={{ flex: 1 }}><T bold>{title}</T><T size={14} color={C.mut}>{sub}</T></View>{on && <Icon name="check" color={C.green} size={18} />}
    </Pressable>;
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 8 }}><H size={26}>Where to look</H><Round icon="close" label="Close" onPress={back} /></View>
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 10 }}>
      <T color={C.mut}>Movers who work in this area show up first.</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, marginTop: 6 }}>
        <Icon name="search" size={20} color={C.mut} />
        <TextInput accessibilityLabel="City and state, or ZIP" value={text} onChangeText={setText} placeholder="City and state, or ZIP" placeholderTextColor={C.faint} autoCorrect={false} returnKeyType="search" onSubmitEditing={() => text.trim() && go(text)} clearButtonMode="while-editing" style={{ flex: 1, fontSize: 16, color: C.ink, height: 52 }} />
      </View>
      <Btn title="Show movers here" disabled={!text.trim()} onPress={() => go(text)} />
      <ErrorLine text={err} />
      <View style={{ marginTop: 10 }}>
        {!!pickup && <Row icon="pin" title={pickup} sub="Where your move starts" on={s.place === pickup} onPress={() => go(pickup)} />}
        <Row icon="pin" title={busy ? 'Finding you…' : 'Use my current location'} sub="Only to find movers near you. Nothing else is kept." on={false} onPress={here} />
      </View>
    </ScrollView>
  </View>;
}
