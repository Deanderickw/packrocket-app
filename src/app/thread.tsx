import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSession } from '../lib/api';
import { shortDate } from '../lib/load';
import { api, useLive } from '../lib/live';
import { useStore } from '../lib/store';
import { safetyMenu } from '../lib/report';
import { back, Empty, H, Round, T } from '../ui/kit';
import { C } from '../ui/theme';

const QUICK = ['32 inches at the turn', 'Park in the alley', "I'll text the gate code"];
type Bubble = { id: string; mine: boolean; text: string };
// Chat for a booked move. With ?lead= it is a real conversation; without, the demo one.
export default function Thread() {
  const { lead } = useLocalSearchParams<{ lead?: string }>(), s = useStore(), demoMover = s.mover(s.move.moverId);
  const live = useLive(() => api.thread(lead!), 6000, !!lead), role = getSession()?.role ?? 'customer';
  const { top, bottom } = useSafeAreaInsets(), [text, setText] = useState(''), [pending, setPending] = useState<Bubble[]>([]), list = useRef<ScrollViewInstance>(null);
  if (lead && !live.data) return live.error ? <Empty title="Can't open this chat" text={live.error} action="Go back" onPress={back} /> : null;
  if (!lead && (!demoMover || s.move.status !== 'booked')) return <Empty title="Chat opens when you book" text="Until then, your number stays private." action="Go back" onPress={back} />;
  const t = live.data?.lead, title = lead ? (role === 'mover' ? t!.customerName : t!.moverName) : demoMover!.name;
  const sub = lead ? (t!.moveDate ? shortDate(t!.moveDate) : '') : `${shortDate(s.move.date)}, ${s.move.window}`;
  const color = lead ? C.green : demoMover!.color, onColor = lead ? '#fff' : demoMover!.onColor;
  const bubbles: Bubble[] = lead ? [...live.data!.messages.map((x) => ({ id: x.id, mine: x.sender_type === role, text: x.body })), ...pending] : s.move.messages.map((x) => ({ id: x.id, mine: x.mine, text: x.text }));
  const send = async (raw: string) => {
    const body = raw.trim(); if (!body) return; setText('');
    if (!lead) return s.say(body);
    const temp = { id: `p${Date.now()}`, mine: true, text: body }; setPending((p) => [...p, temp]);
    try { await api.say(lead, body); await live.reload(); } catch { setText(body); }
    setPending((p) => p.filter((x) => x !== temp));
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ backgroundColor: color, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Round icon="back" label="Back" bg="#fff" onPress={back} /><View style={{ flex: 1 }}><H color={onColor} numberOfLines={1}>{title}</H>{!!sub && <T size={15} color={onColor}>{sub}</T>}</View>{!!lead && <Round icon="more" label="Report" bg="#fff" onPress={() => safetyMenu({ kind: role === 'mover' ? 'customer' : 'mover', targetId: lead, name: title })} />}</View>
    <ScrollView ref={list} style={{ flex: 1 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 16, gap: 8 }}>{bubbles.map((x) => <View key={x.id} style={{ alignSelf: x.mine ? 'flex-end' : 'flex-start', maxWidth: '78%', backgroundColor: x.mine ? C.green : C.fill, borderRadius: 20, borderBottomRightRadius: x.mine ? 6 : 20, borderBottomLeftRadius: x.mine ? 20 : 6, paddingVertical: 11, paddingHorizontal: 15 }}><T color={x.mine ? '#fff' : C.ink}>{x.text}</T></View>)}</ScrollView>
    {role === 'customer' && <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>{QUICK.map((q) => <Pressable key={q} accessibilityRole="button" onPress={() => send(q)} style={{ height: 44, borderRadius: 99, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 16, justifyContent: 'center' }}><T size={15} bold>{q}</T></Pressable>)}</ScrollView>}
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: Math.max(12, bottom) }}><TextInput accessibilityLabel="Message" value={text} onChangeText={setText} onSubmitEditing={() => send(text)} placeholder="Message" placeholderTextColor={C.mut} returnKeyType="send" style={{ flex: 1, height: 48, borderRadius: 99, borderWidth: 1, borderColor: '#BCCBC2', paddingHorizontal: 18, fontSize: 16, color: C.ink }} /><Round icon="send" label="Send" size={48} bg={C.green} color="#fff" onPress={() => send(text)} /></View>
  </KeyboardAvoidingView>;
}
