import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shortDate } from '../lib/load';
import { useStore } from '../lib/store';
import { back, Empty, H, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

const QUICK = ['32 inches at the turn', 'Park in the alley', "I'll text the gate code"];
export default function Thread() {
  const { move, mover, say } = useStore(), m = mover(move.moverId), { top, bottom } = useSafeAreaInsets(), [text, setText] = useState(''), list = useRef<ScrollViewInstance>(null);
  if (!m || move.status !== 'booked') return <Empty title="Chat opens when you book" text="Until then, your number stays private." action="Go back" onPress={back} />;
  const send = (t: string) => { if (t.trim()) { say(t.trim()); setText(''); } };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ backgroundColor: m.color, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Round icon="back" label="Back" bg="#fff" onPress={back} /><View style={{ flex: 1 }}><H color={m.onColor} numberOfLines={1}>{m.name}</H><T size={15} color={m.onColor}>{shortDate(move.date)}, {move.window}</T></View></View>
    <ScrollView ref={list} style={{ flex: 1 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 16, gap: 8 }}>{move.messages.map((x) => <View key={x.id} style={{ alignSelf: x.mine ? 'flex-end' : 'flex-start', maxWidth: '78%', backgroundColor: x.mine ? C.green : C.fill, borderRadius: 20, borderBottomRightRadius: x.mine ? 6 : 20, borderBottomLeftRadius: x.mine ? 20 : 6, paddingVertical: 11, paddingHorizontal: 15 }}><T color={x.mine ? '#fff' : C.ink}>{x.text}</T></View>)}</ScrollView>
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>{QUICK.map((q) => <Pressable key={q} accessibilityRole="button" onPress={() => send(q)} style={{ height: 44, borderRadius: 99, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 16, justifyContent: 'center' }}><T size={15} bold>{q}</T></Pressable>)}</ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: Math.max(12, bottom) }}><TextInput accessibilityLabel="Message" value={text} onChangeText={setText} onSubmitEditing={() => send(text)} placeholder="Message" placeholderTextColor={C.mut} returnKeyType="send" style={{ flex: 1, height: 48, borderRadius: 99, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 18, fontSize: 16, color: C.ink }} /><Round icon="send" label="Send" size={48} bg={C.green} color="#fff" onPress={() => send(text)} /></View>
  </KeyboardAvoidingView>;
}
